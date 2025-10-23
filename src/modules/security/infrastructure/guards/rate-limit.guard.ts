import {
  Injectable,
  ExecutionContext,
  HttpException,
  HttpStatus,
  CanActivate,
  Logger,
} from "@nestjs/common";
import { IpBlocklistService } from "../services/ip-blocklist.service";
import { SecurityLoggerService } from "../services/security-logger.service";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";

interface RateLimitEntry {
  count: number;
  firstRequest: number;
  isBlocked: boolean;
  blockExpiry?: number;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);
  private readonly requestCounts = new Map<string, RateLimitEntry>();
  private readonly windowMs = 60 * 1000; // 1 minuto
  private readonly maxRequests = 100; // máximo de requests por janela
  private readonly watchlistMaxRequests = 20; // máximo para IPs na watchlist

  constructor(
    private readonly ipBlocklistService: IpBlocklistService,
    private readonly securityLogger: SecurityLoggerService,
    private reflector: Reflector
  ) {
    // Limpar cache a cada 5 minutos
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const ip = this.getClientIP(request);

    try {
      // Verificar se o IP está temporariamente bloqueado
      const entry = this.requestCounts.get(ip);
      if (
        entry?.isBlocked &&
        entry.blockExpiry &&
        Date.now() < entry.blockExpiry
      ) {
        return false;
      }

      // Verificar se o IP está na watchlist para aplicar rate limiting mais rigoroso
      const isInWatchlist = await this.ipBlocklistService.isInWatchlist(ip);
      const maxAllowed = isInWatchlist
        ? this.watchlistMaxRequests
        : this.maxRequests;

      // Contar a requisição
      this.trackRequest(ip);

      // Verificar se excedeu o limite
      const currentEntry = this.requestCounts.get(ip);
      if (currentEntry && this.isRateLimited(currentEntry, maxAllowed)) {
        await this.blockIp(ip, isInWatchlist);
        throw new HttpException(
          "Rate limit exceeded",
          HttpStatus.TOO_MANY_REQUESTS
        );
      }

      // Log atividade para IPs na watchlist
      if (isInWatchlist) {
        await this.securityLogger.logSecurityEvent(
          "watchlist_ip_activity",
          ip,
          {
            userAgent: request.get("User-Agent"),
            url: request.url,
            method: request.method,
          },
          "low"
        );
      }

      return true;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      // Log de erro
      await this.securityLogger.logSecurityEvent(
        "rate_limit_error",
        ip,
        {
          error: error.message,
          userAgent: request.get("User-Agent"),
          url: request.url,
        },
        "medium"
      );

      // Em caso de erro, permitir a requisição mas registrar o evento
      return true;
    }
  }

  private getClientIP(request: Request): string {
    // Reutilizar a lógica do middleware de segurança
    const headers = [
      "x-forwarded-for",
      "x-real-ip",
      "x-client-ip",
      "cf-connecting-ip",
      "x-cluster-client-ip",
      "forwarded",
    ];

    for (const header of headers) {
      const value = request.get(header);
      if (value) {
        const ip = value.split(",")[0].trim();
        if (this.isValidIP(ip)) {
          return ip;
        }
      }
    }

    return request.ip || request.connection.remoteAddress || "unknown";
  }

  private isValidIP(ip: string): boolean {
    // Validação IPv4
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (ipv4Regex.test(ip)) {
      const parts = ip.split(".").map(Number);
      return parts.every((part) => part >= 0 && part <= 255);
    }

    // Validação IPv6 básica
    const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
    return ipv6Regex.test(ip);
  }

  private trackRequest(ip: string): void {
    const now = Date.now();
    const entry = this.requestCounts.get(ip);

    if (!entry) {
      // Primeira requisição deste IP
      this.requestCounts.set(ip, {
        count: 1,
        firstRequest: now,
        isBlocked: false,
      });
      return;
    }

    // Verificar se ainda está na janela de tempo
    if (now - entry.firstRequest < this.windowMs) {
      entry.count++;
    } else {
      // Reiniciar contador - nova janela de tempo
      entry.count = 1;
      entry.firstRequest = now;
      entry.isBlocked = false;
    }
  }

  private isRateLimited(entry: RateLimitEntry, maxAllowed: number): boolean {
    return entry.count > maxAllowed;
  }

  private async blockIp(ip: string, isInWatchlist: boolean): Promise<void> {
    const entry = this.requestCounts.get(ip);
    if (entry) {
      entry.isBlocked = true;
      entry.blockExpiry = Date.now() + this.windowMs;

      this.logger.warn(
        `IP ${ip} bloqueado por rate limiting. Expira em: ${new Date(entry.blockExpiry).toISOString()}`
      );

      // Log do evento de rate limit excedido
      const logType = isInWatchlist
        ? "rate_limit_exceeded_watchlist"
        : "rate_limit_exceeded";
      const severity = isInWatchlist ? "medium" : "low";

      await this.securityLogger.logSecurityEvent(
        logType,
        ip,
        {
          requestCount: entry.count,
          maxAllowed: isInWatchlist
            ? this.watchlistMaxRequests
            : this.maxRequests,
          timeWindow: this.windowMs / 1000,
        },
        severity
      );

      // Track suspicious activity para IPs normais
      if (!isInWatchlist) {
        await this.ipBlocklistService.trackSuspiciousActivity(ip);
      }
    }
  }

  private cleanup(): void {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [ip, entry] of this.requestCounts.entries()) {
      // Remover entradas antigas ou que expiraram o bloqueio
      const isOld = now - entry.firstRequest > this.windowMs;
      const blockExpired = entry.blockExpiry && now > entry.blockExpiry;

      if (isOld || blockExpired) {
        this.requestCounts.delete(ip);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.logger.debug(
        `Rate limit cache cleaned: ${cleanedCount} entries removed`
      );
    }
  }

  // Métodos para monitoramento
  getCurrentStats(): {
    totalTrackedIps: number;
    blockedIps: number;
    activeRequests: number;
  } {
    const now = Date.now();
    let blockedIps = 0;
    let activeRequests = 0;

    for (const entry of this.requestCounts.values()) {
      if (entry.isBlocked && entry.blockExpiry && now < entry.blockExpiry) {
        blockedIps++;
      }
      if (now - entry.firstRequest < this.windowMs) {
        activeRequests += entry.count;
      }
    }

    return {
      totalTrackedIps: this.requestCounts.size,
      blockedIps,
      activeRequests,
    };
  }

  isIpBlocked(ip: string): boolean {
    const entry = this.requestCounts.get(ip);
    return (
      entry?.isBlocked === true &&
      entry.blockExpiry !== undefined &&
      Date.now() < entry.blockExpiry
    );
  }

  unblockIp(ip: string): boolean {
    const entry = this.requestCounts.get(ip);
    if (entry?.isBlocked) {
      entry.isBlocked = false;
      entry.blockExpiry = undefined;
      this.logger.log(`IP ${ip} desbloqueado manualmente`);
      return true;
    }
    return false;
  }
}
