import {
  Injectable,
  NestMiddleware,
  ForbiddenException,
  Logger,
} from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { ThreatAnalyzerService } from "../services/threat-analyzer.service";
import { IpBlocklistService } from "../services/ip-blocklist.service";
import { SecurityLoggerService } from "../services/security-logger.service";

// ✅ Interfaces implementadas
interface SecurityMetrics {
  totalRequests: number;
  blockedRequests: number;
  averageProcessingTime: number;
  requestsByCountry: Record<string, number>;
  botDetections: number;
  honeypotHits: number;
  ddosAttempts: number;
  lastReset: Date;
}

interface CacheEntry {
  isBlocked: boolean;
  timestamp: number;
  ttl: number;
}

interface RateLimitEntry {
  count: number;
  windowStart: number;
  blocked: boolean;
}

interface GeolocationData {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  isp: string;
  isVpn: boolean;
  isProxy: boolean;
}

@Injectable()
export class SecurityMiddleware implements NestMiddleware {
  private readonly logger = new Logger(SecurityMiddleware.name);

  // ✅ Cache implementado
  private readonly ipCache = new Map<string, CacheEntry>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutos

  // ✅ Métricas implementadas
  private readonly metrics: SecurityMetrics = {
    totalRequests: 0,
    blockedRequests: 0,
    averageProcessingTime: 0,
    requestsByCountry: {},
    botDetections: 0,
    honeypotHits: 0,
    ddosAttempts: 0,
    lastReset: new Date(),
  };

  // ✅ Whitelist implementada
  private readonly TRUSTED_IPS = new Set([
    "127.0.0.1",
    "::1",
    // Cloudflare IPs (exemplo)
    "103.21.244.0/22",
    "103.22.200.0/22",
    // Google bot IPs (exemplo)
    "66.249.64.0/19",
    // Health check IPs
    "10.0.0.0/8",
    "172.16.0.0/12",
    "192.168.0.0/16",
    // Adicionar IPs confiáveis via ENV
    ...(process.env.TRUSTED_IPS?.split(",") || []),
  ]);

  // ✅ Países bloqueados configuráveis
  private readonly BLOCKED_COUNTRIES = new Set([
    // Configurável via ENV
    ...(process.env.BLOCKED_COUNTRIES?.split(",") || []),
  ]);

  // ✅ Rate limiting implementado
  private readonly rateLimitMap = new Map<string, RateLimitEntry>();
  private readonly RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
  private readonly RATE_LIMIT_MAX_REQUESTS = parseInt(
    process.env.RATE_LIMIT_MAX || "100"
  );

  // ✅ Honeypot paths
  private readonly HONEYPOT_PATHS = new Set([
    "/admin",
    "/phpmyadmin",
    "/wp-admin",
    "/xmlrpc.php",
    "/.env",
    "/config.php",
    "/login.php",
    "/administrator",
    "/wp-login.php",
    "/robots.txt", // Se não existir
  ]);

  // ✅ Bot signatures
  private readonly BOT_SIGNATURES = [
    /crawl|spider|bot|scraper/i,
    /python-requests|urllib|curl|wget/i,
    /headless|phantom|selenium/i,
    /scan|probe|exploit/i,
  ];

  constructor(
    private readonly threatAnalyzerService: ThreatAnalyzerService,
    private readonly ipBlocklistService: IpBlocklistService,
    private readonly securityLogger: SecurityLoggerService
  ) {
    // Reset métricas a cada hora
    setInterval(() => this.resetMetrics(), 60 * 60 * 1000);
    // Limpar cache expirado a cada 10 minutos
    setInterval(() => this.cleanupCache(), 10 * 60 * 1000);
    // Limpar rate limit expirado a cada 5 minutos
    setInterval(() => this.cleanupRateLimit(), 5 * 60 * 1000);
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const ip = this.getClientIP(req);
    const userAgent = req.get("User-Agent") || "unknown";
    const url = req.originalUrl || req.url;
    const method = req.method;

    // ✅ Atualizar métricas
    this.metrics.totalRequests++;

    try {
      this.logger.debug(`${method} ${url} - IP: ${ip}`);

      // ✅ Verificar whitelist primeiro
      if (this.isTrustedIP(ip)) {
        this.logger.debug(`Trusted IP bypassing security: ${ip}`);
        this.addSecurityHeaders(res);
        return next();
      }

      // ✅ DDoS protection - Rate limiting
      if (this.isRateLimited(ip)) {
        this.metrics.ddosAttempts++;
        await this.securityLogger.logSecurityEvent(
          "rate_limit_exceeded",
          ip,
          { userAgent, url, method },
          "high"
        );
        this.metrics.blockedRequests++;
        throw new ForbiddenException("Rate limit exceeded - too many requests");
      }

      // ✅ Honeypot detection
      if (this.isHoneypotPath(url)) {
        this.metrics.honeypotHits++;
        await this.securityLogger.logSecurityEvent(
          "honeypot_hit",
          ip,
          { userAgent, url, method },
          "critical"
        );
        // Bloquear IP automaticamente
        await this.ipBlocklistService.addToBlocklist(
          ip,
          "Honeypot hit",
          24 * 60 * 60
        ); // 24h
        this.metrics.blockedRequests++;
        throw new ForbiddenException("Access denied");
      }

      // ✅ Bot detection
      if (this.isSuspiciousBot(userAgent, req)) {
        this.metrics.botDetections++;
        await this.securityLogger.logSecurityEvent(
          "bot_detected",
          ip,
          {
            userAgent,
            url,
            method,
            headers: this.sanitizeHeaders(req.headers),
          },
          "medium"
        );
        // Não bloquear imediatamente, mas logar
      }

      // ✅ Verificação de IP bloqueado com cache
      const isBlocked = await this.isIPBlocked(ip);
      if (isBlocked) {
        await this.securityLogger.logSecurityEvent(
          "blocked_ip_attempt",
          ip,
          { userAgent, url, method },
          "high"
        );
        this.metrics.blockedRequests++;
        throw new ForbiddenException("Access denied - IP blocked");
      }

      // ✅ Geolocation check
      await this.performGeolocationCheck(ip, userAgent, url);

      // Análise de ameaças original
      const threat = await this.threatAnalyzerService.analyzeThreat(
        ip,
        userAgent,
        url,
        { ...req.body, ...req.query },
        req.headers
      );

      if (threat) {
        await this.securityLogger.logSecurityEvent(
          "threat_detected",
          ip,
          {
            userAgent,
            url,
            method,
            body: req.body,
            headers: this.sanitizeHeaders(req.headers),
            threat,
          },
          threat.severity
        );

        if (threat.blocked) {
          await this.ipBlocklistService.trackSuspiciousActivity(ip);
          this.metrics.blockedRequests++;
          throw new ForbiddenException({
            message: "Request blocked by security system",
            threatType: threat.threatType,
            severity: threat.severity,
            timestamp: threat.timestamp,
          });
        }
      }

      // Verificações adicionais de segurança
      await this.performAdditionalSecurityChecks(req, ip, userAgent);

      // Adicionar headers de segurança
      this.addSecurityHeaders(res);

      // ✅ Atualizar métricas de performance
      const processingTime = Date.now() - startTime;
      this.updateProcessingTimeMetrics(processingTime);

      next();
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.updateProcessingTimeMetrics(processingTime);

      if (error instanceof ForbiddenException) {
        this.logger.warn(
          `Requisição bloqueada: ${method} ${url} - IP: ${ip} - Tempo: ${processingTime}ms`
        );
        res.status(403).json({
          statusCode: 403,
          message: error.message,
          timestamp: new Date().toISOString(),
          path: url,
        });
        return;
      }

      this.logger.error(
        `Erro no middleware de segurança: ${error.message}`,
        error.stack
      );
      next(error);
    }
  }

  // ✅ Cache de IPs implementado
  private async isIPBlocked(ip: string): Promise<boolean> {
    const cached = this.ipCache.get(ip);

    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.isBlocked;
    }

    // Buscar no banco se não estiver em cache
    const isBlocked = await this.ipBlocklistService.isBlocked(ip);

    // Armazenar no cache
    this.ipCache.set(ip, {
      isBlocked,
      timestamp: Date.now(),
      ttl: this.CACHE_TTL,
    });

    return isBlocked;
  }

  // ✅ Whitelist implementada
  private isTrustedIP(ip: string): boolean {
    // Verificação direta
    if (this.TRUSTED_IPS.has(ip)) {
      return true;
    }

    // Verificação de CIDR (simplificada)
    for (const trustedRange of this.TRUSTED_IPS) {
      if (trustedRange.includes("/") && this.isIPInRange(ip, trustedRange)) {
        return true;
      }
    }

    return false;
  }

  private isIPInRange(ip: string, cidr: string): boolean {
    // Implementação simplificada para IPv4
    if (!cidr.includes("/")) return false;

    const [network, prefixLength] = cidr.split("/");
    const prefixLen = parseInt(prefixLength);

    // Conversão básica (em produção, usar library específica)
    const ipParts = ip.split(".").map(Number);
    const networkParts = network.split(".").map(Number);

    if (ipParts.length !== 4 || networkParts.length !== 4) return false;

    const ipNum =
      (ipParts[0] << 24) + (ipParts[1] << 16) + (ipParts[2] << 8) + ipParts[3];
    const networkNum =
      (networkParts[0] << 24) +
      (networkParts[1] << 16) +
      (networkParts[2] << 8) +
      networkParts[3];
    const mask = (-1 << (32 - prefixLen)) >>> 0;

    return (ipNum & mask) === (networkNum & mask);
  }

  // ✅ Rate limiting implementado
  private isRateLimited(ip: string): boolean {
    const now = Date.now();
    const entry = this.rateLimitMap.get(ip);

    if (!entry) {
      this.rateLimitMap.set(ip, {
        count: 1,
        windowStart: now,
        blocked: false,
      });
      return false;
    }

    // Reset window se expirou
    if (now - entry.windowStart > this.RATE_LIMIT_WINDOW) {
      entry.count = 1;
      entry.windowStart = now;
      entry.blocked = false;
      return false;
    }

    entry.count++;

    if (entry.count > this.RATE_LIMIT_MAX_REQUESTS) {
      entry.blocked = true;
      return true;
    }

    return false;
  }

  // ✅ Honeypot implementado
  private isHoneypotPath(url: string): boolean {
    const path = url.split("?")[0].toLowerCase(); // Remove query params
    return this.HONEYPOT_PATHS.has(path);
  }

  // ✅ Bot detection implementado
  private isSuspiciousBot(userAgent: string, req: Request): boolean {
    // Verificar signatures conhecidas
    for (const signature of this.BOT_SIGNATURES) {
      if (signature.test(userAgent)) {
        return true;
      }
    }

    // Verificar padrões suspeitos
    if (!userAgent || userAgent.length < 10) {
      return true;
    }

    // Headers ausentes típicos de bots
    if (!req.get("accept") || !req.get("accept-language")) {
      return true;
    }

    // User-Agent muito genérico
    if (userAgent === "Mozilla/5.0" || userAgent.includes("compatible")) {
      return true;
    }

    return false;
  }

  // ✅ Geolocation implementada
  private async performGeolocationCheck(
    ip: string,
    userAgent: string,
    url: string
  ): Promise<void> {
    try {
      // Simulação de geolocation (em produção, usar serviço real como MaxMind)
      const geoData = await this.getGeolocationData(ip);

      if (geoData && this.BLOCKED_COUNTRIES.has(geoData.countryCode)) {
        this.metrics.requestsByCountry[geoData.countryCode] =
          (this.metrics.requestsByCountry[geoData.countryCode] || 0) + 1;

        await this.securityLogger.logSecurityEvent(
          "blocked_country",
          ip,
          {
            userAgent,
            url,
            country: geoData.country,
            countryCode: geoData.countryCode,
          },
          "high"
        );

        throw new ForbiddenException(`Access denied from ${geoData.country}`);
      }

      // Detectar VPN/Proxy suspeitos
      if (geoData && (geoData.isVpn || geoData.isProxy)) {
        await this.securityLogger.logSecurityEvent(
          "vpn_proxy_detected",
          ip,
          { userAgent, url, ...geoData },
          "medium"
        );
      }
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      // Falha na geolocation não deve bloquear a requisição
      this.logger.warn(`Geolocation check failed for ${ip}: ${error.message}`);
    }
  }

  private async getGeolocationData(
    ip: string
  ): Promise<GeolocationData | null> {
    // Simulação - em produção, integrar com MaxMind GeoIP2 ou similar
    if (
      ip.startsWith("127.") ||
      ip.startsWith("192.168.") ||
      ip.startsWith("10.")
    ) {
      return {
        country: "Local",
        countryCode: "LOCAL",
        region: "Private",
        city: "Private",
        isp: "Private Network",
        isVpn: false,
        isProxy: false,
      };
    }

    // Simulação de resposta
    return null;
  }

  private getClientIP(req: Request): string {
    const headers = [
      "x-forwarded-for",
      "x-real-ip",
      "x-client-ip",
      "cf-connecting-ip",
      "x-cluster-client-ip",
      "forwarded",
    ];

    for (const header of headers) {
      const value = req.get(header);
      if (value) {
        const ip = value.split(",")[0].trim();
        if (this.isValidIP(ip)) {
          return ip;
        }
      }
    }

    return req.ip || req.connection.remoteAddress || "unknown";
  }

  private isValidIP(ip: string): boolean {
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
    return ipv4Regex.test(ip) || ipv6Regex.test(ip);
  }

  private sanitizeHeaders(headers: any): any {
    const sensitiveHeaders = [
      "authorization",
      "cookie",
      "x-api-key",
      "x-auth-token",
    ];

    const sanitized = { ...headers };
    for (const header of sensitiveHeaders) {
      if (sanitized[header]) {
        sanitized[header] = "[REDACTED]";
      }
    }

    return sanitized;
  }

  private async performAdditionalSecurityChecks(
    req: Request,
    ip: string,
    userAgent: string
  ): Promise<void> {
    // Verificar Content-Length excessivo
    const contentLength = req.get("content-length");
    if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) {
      await this.securityLogger.logSecurityEvent(
        "excessive_content_length",
        ip,
        { userAgent, contentLength },
        "medium"
      );
    }

    // Verificar headers suspeitos
    const suspiciousHeaders = [
      "x-originating-ip",
      "x-remote-ip",
      "x-remote-addr",
    ];

    for (const header of suspiciousHeaders) {
      if (req.get(header)) {
        await this.securityLogger.logSecurityEvent(
          "suspicious_header",
          ip,
          { userAgent, header, value: req.get(header) },
          "low"
        );
      }
    }

    // Verificar métodos HTTP incomuns
    const commonMethods = ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"];
    if (!commonMethods.includes(req.method)) {
      await this.securityLogger.logSecurityEvent(
        "unusual_http_method",
        ip,
        { userAgent, method: req.method },
        "medium"
      );
    }
  }

  private addSecurityHeaders(res: Response): void {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "geolocation=(), camera=(), microphone=()"
    );
    res.removeHeader("X-Powered-By");
    res.removeHeader("Server");
  }

  // ✅ Métricas implementadas
  private updateProcessingTimeMetrics(processingTime: number): void {
    this.metrics.averageProcessingTime =
      (this.metrics.averageProcessingTime + processingTime) /
      this.metrics.totalRequests;
  }

  private resetMetrics(): void {
    Object.assign(this.metrics, {
      totalRequests: 0,
      blockedRequests: 0,
      averageProcessingTime: 0,
      requestsByCountry: {},
      botDetections: 0,
      honeypotHits: 0,
      ddosAttempts: 0,
      lastReset: new Date(),
    });
    this.logger.log("Security metrics reset");
  }

  private cleanupCache(): void {
    const now = Date.now();
    for (const [ip, entry] of this.ipCache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.ipCache.delete(ip);
      }
    }
  }

  private cleanupRateLimit(): void {
    const now = Date.now();
    for (const [ip, entry] of this.rateLimitMap.entries()) {
      if (now - entry.windowStart > this.RATE_LIMIT_WINDOW * 2) {
        this.rateLimitMap.delete(ip);
      }
    }
  }

  // Métodos públicos para monitoramento
  getSecurityMetrics(): SecurityMetrics {
    return { ...this.metrics };
  }

  getTrustedIPs(): string[] {
    return Array.from(this.TRUSTED_IPS);
  }

  addTrustedIP(ip: string): void {
    this.TRUSTED_IPS.add(ip);
    this.logger.log(`Added trusted IP: ${ip}`);
  }

  removeTrustedIP(ip: string): void {
    this.TRUSTED_IPS.delete(ip);
    this.logger.log(`Removed trusted IP: ${ip}`);
  }
}
