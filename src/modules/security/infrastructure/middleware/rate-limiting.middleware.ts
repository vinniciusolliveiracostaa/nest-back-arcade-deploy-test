import {
  Injectable,
  NestMiddleware,
  ForbiddenException,
  Logger,
} from "@nestjs/common";
import { Request, Response, NextFunction } from "express";

interface RateLimitEntry {
  count: number;
  windowStart: number;
  blocked: boolean;
  blockUntil?: number;
}

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  blockDurationMs: number;
  skipSuccessfulRequests: boolean;
  skipFailedRequests: boolean;
}

@Injectable()
export class RateLimitingMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RateLimitingMiddleware.name);
  private readonly rateLimitMap = new Map<string, RateLimitEntry>();

  private readonly config: RateLimitConfig = {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000"), // 1 minuto
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100"),
    blockDurationMs: parseInt(
      process.env.RATE_LIMIT_BLOCK_DURATION || "900000"
    ), // 15 minutos
    skipSuccessfulRequests: false,
    skipFailedRequests: false,
  };

  constructor() {
    // Limpar rate limit expirado a cada 5 minutos
    setInterval(() => this.cleanupExpiredEntries(), 5 * 60 * 1000);
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const ip = this.getClientIP(req);
    const userAgent = req.get("User-Agent") || "unknown";

    // Verificar se IP está bloqueado
    if (this.isIPBlocked(ip)) {
      this.logger.warn(
        `Rate limit exceeded for IP: ${ip} - User-Agent: ${userAgent}`
      );
      throw new ForbiddenException("Rate limit exceeded - too many requests");
    }

    // Verificar rate limit
    if (this.isRateLimited(ip)) {
      this.logger.warn(
        `Rate limit exceeded for IP: ${ip} - User-Agent: ${userAgent}`
      );
      this.blockIP(ip);
      throw new ForbiddenException("Rate limit exceeded - too many requests");
    }

    // Incrementar contador
    this.incrementCounter(ip);

    // Adicionar listener para resposta
    res.on("finish", () => {
      if (this.config.skipSuccessfulRequests && res.statusCode < 400) {
        this.decrementCounter(ip);
      }
      if (this.config.skipFailedRequests && res.statusCode >= 400) {
        this.decrementCounter(ip);
      }
    });

    next();
  }

  private getClientIP(req: Request): string {
    // Verificar headers de proxy
    const xForwardedFor = req.get("X-Forwarded-For");
    if (xForwardedFor) {
      return xForwardedFor.split(",")[0].trim();
    }

    const xRealIP = req.get("X-Real-IP");
    if (xRealIP) {
      return xRealIP;
    }

    const cfConnectingIP = req.get("CF-Connecting-IP");
    if (cfConnectingIP) {
      return cfConnectingIP;
    }

    return req.ip || req.connection.remoteAddress || "unknown";
  }

  private isIPBlocked(ip: string): boolean {
    const entry = this.rateLimitMap.get(ip);
    if (!entry) return false;

    if (entry.blocked && entry.blockUntil) {
      if (Date.now() < entry.blockUntil) {
        return true;
      } else {
        // Desbloquear se o tempo expirou
        entry.blocked = false;
        delete entry.blockUntil;
        entry.count = 0;
        entry.windowStart = Date.now();
      }
    }

    return false;
  }

  private isRateLimited(ip: string): boolean {
    const entry = this.rateLimitMap.get(ip);
    if (!entry) return false;

    const now = Date.now();

    // Reset window se expirou
    if (now - entry.windowStart > this.config.windowMs) {
      entry.count = 1;
      entry.windowStart = now;
      return false;
    }

    return entry.count >= this.config.maxRequests;
  }

  private incrementCounter(ip: string): void {
    const now = Date.now();
    let entry = this.rateLimitMap.get(ip);

    if (!entry) {
      entry = {
        count: 0,
        windowStart: now,
        blocked: false,
      };
      this.rateLimitMap.set(ip, entry);
    }

    // Reset window se expirou
    if (now - entry.windowStart > this.config.windowMs) {
      entry.count = 1;
      entry.windowStart = now;
    } else {
      entry.count++;
    }
  }

  private decrementCounter(ip: string): void {
    const entry = this.rateLimitMap.get(ip);
    if (entry && entry.count > 0) {
      entry.count--;
    }
  }

  private blockIP(ip: string): void {
    const entry = this.rateLimitMap.get(ip);
    if (entry) {
      entry.blocked = true;
      entry.blockUntil = Date.now() + this.config.blockDurationMs;
    }
  }

  private cleanupExpiredEntries(): void {
    const now = Date.now();
    const expiredIPs: string[] = [];

    for (const [ip, entry] of this.rateLimitMap.entries()) {
      // Remover entradas expiradas (mais de 1 hora)
      if (now - entry.windowStart > 60 * 60 * 1000) {
        expiredIPs.push(ip);
      }
    }

    for (const ip of expiredIPs) {
      this.rateLimitMap.delete(ip);
    }

    if (expiredIPs.length > 0) {
      this.logger.debug(
        `Cleaned up ${expiredIPs.length} expired rate limit entries`
      );
    }
  }

  // Métodos públicos para administração
  getRateLimitStats(): any {
    const now = Date.now();
    const stats = {
      totalEntries: this.rateLimitMap.size,
      blockedIPs: 0,
      activeEntries: 0,
      config: this.config,
    };

    for (const entry of this.rateLimitMap.values()) {
      if (entry.blocked && entry.blockUntil && now < entry.blockUntil) {
        stats.blockedIPs++;
      }
      if (now - entry.windowStart <= this.config.windowMs) {
        stats.activeEntries++;
      }
    }

    return stats;
  }

  unblockIP(ip: string): boolean {
    const entry = this.rateLimitMap.get(ip);
    if (entry && entry.blocked) {
      entry.blocked = false;
      delete entry.blockUntil;
      entry.count = 0;
      entry.windowStart = Date.now();
      this.logger.log(`IP ${ip} unblocked manually`);
      return true;
    }
    return false;
  }

  clearRateLimit(ip: string): boolean {
    return this.rateLimitMap.delete(ip);
  }

  updateConfig(newConfig: Partial<RateLimitConfig>): void {
    Object.assign(this.config, newConfig);
    this.logger.log(`Rate limit config updated: ${JSON.stringify(newConfig)}`);
  }
}
