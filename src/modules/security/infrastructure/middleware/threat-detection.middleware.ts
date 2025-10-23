import {
  Injectable,
  NestMiddleware,
  ForbiddenException,
  Logger,
} from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { ThreatAnalyzerService } from "../services/threat-analyzer.service";
import { SecurityLoggerService } from "../services/security-logger.service";

interface ThreatMetrics {
  totalRequests: number;
  botDetections: number;
  honeypotHits: number;
  suspiciousActivity: number;
  blockedRequests: number;
  lastReset: Date;
}

@Injectable()
export class ThreatDetectionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ThreatDetectionMiddleware.name);

  private readonly metrics: ThreatMetrics = {
    totalRequests: 0,
    botDetections: 0,
    honeypotHits: 0,
    suspiciousActivity: 0,
    blockedRequests: 0,
    lastReset: new Date(),
  };

  // Whitelist de IPs confiáveis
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

  // Países bloqueados configuráveis
  private readonly BLOCKED_COUNTRIES = new Set([
    // Configurável via ENV
    ...(process.env.BLOCKED_COUNTRIES?.split(",") || []),
  ]);

  // Honeypot paths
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

  // Bot signatures
  private readonly BOT_SIGNATURES = [
    /crawl|spider|bot|scraper/i,
    /python-requests|urllib|curl|wget/i,
    /headless|phantom|selenium/i,
    /scan|probe|exploit/i,
  ];

  constructor(
    private readonly threatAnalyzerService: ThreatAnalyzerService,
    private readonly securityLogger: SecurityLoggerService
  ) {
    // Reset métricas a cada hora
    setInterval(() => this.resetMetrics(), 60 * 60 * 1000);
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const ip = this.getClientIP(req);
    const userAgent = req.get("User-Agent") || "unknown";
    const url = req.originalUrl || req.url;
    const method = req.method;

    // Atualizar métricas
    this.metrics.totalRequests++;

    try {
      this.logger.debug(`${method} ${url} - IP: ${ip}`);

      // Verificar whitelist primeiro
      if (this.isTrustedIP(ip)) {
        this.logger.debug(`Trusted IP bypassing threat detection: ${ip}`);
        return next();
      }

      // Honeypot detection
      if (this.isHoneypotPath(url)) {
        this.metrics.honeypotHits++;
        await this.securityLogger.logSecurityEvent(
          "honeypot_hit",
          ip,
          { userAgent, url, method },
          "critical"
        );
        this.metrics.blockedRequests++;
        throw new ForbiddenException("Access denied");
      }

      // Bot detection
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

      // Geolocation check
      await this.performGeolocationCheck(ip, userAgent, url);

      // Análise de ameaças usando o serviço
      const threatDetection = await this.threatAnalyzerService.analyzeThreat(
        ip,
        userAgent,
        url,
        req.body,
        req.headers
      );

      if (threatDetection) {
        this.metrics.suspiciousActivity++;
        await this.handleThreatDetection(threatDetection, ip, userAgent, url);
      }

      // Verificações adicionais de segurança
      await this.performAdditionalSecurityChecks(req, ip, userAgent);

      next();
    } catch (error) {
      this.metrics.blockedRequests++;
      throw error;
    }
  }

  private isTrustedIP(ip: string): boolean {
    if (this.TRUSTED_IPS.has(ip)) return true;

    // Verificar ranges CIDR
    for (const cidr of this.TRUSTED_IPS) {
      if (cidr.includes("/") && this.isIPInRange(ip, cidr)) {
        return true;
      }
    }

    return false;
  }

  private isIPInRange(ip: string, cidr: string): boolean {
    try {
      const [range, bits = "32"] = cidr.split("/");
      const mask = ~(2 ** (32 - parseInt(bits)) - 1);
      const ipLong = this.ipToLong(ip);
      const rangeLong = this.ipToLong(range);
      return (ipLong & mask) === (rangeLong & mask);
    } catch {
      return false;
    }
  }

  private ipToLong(ip: string): number {
    return (
      ip.split(".").reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>>
      0
    );
  }

  private isHoneypotPath(url: string): boolean {
    return this.HONEYPOT_PATHS.has(url);
  }

  private isSuspiciousBot(userAgent: string, req: Request): boolean {
    // Verificar User-Agent suspeito
    for (const signature of this.BOT_SIGNATURES) {
      if (signature.test(userAgent)) {
        return true;
      }
    }

    // Verificar headers suspeitos
    const suspiciousHeaders = [
      "x-requested-with",
      "x-forwarded-for",
      "x-real-ip",
      "cf-connecting-ip",
    ];

    for (const header of suspiciousHeaders) {
      if (req.get(header) && !req.get(header)?.includes("XMLHttpRequest")) {
        return true;
      }
    }

    return false;
  }

  private async performGeolocationCheck(
    ip: string,
    userAgent: string,
    url: string
  ): Promise<void> {
    try {
      const geoData = await this.getGeolocationData(ip);
      if (geoData) {
        // Verificar país bloqueado
        if (this.BLOCKED_COUNTRIES.has(geoData.countryCode)) {
          await this.securityLogger.logSecurityEvent(
            "blocked_country_access",
            ip,
            {
              userAgent,
              url,
              country: geoData.country,
              countryCode: geoData.countryCode,
            },
            "high"
          );
          throw new ForbiddenException("Access denied from your location");
        }

        // Log de VPN/Proxy
        if (geoData.isVpn || geoData.isProxy) {
          await this.securityLogger.logSecurityEvent(
            "vpn_proxy_detected",
            ip,
            {
              userAgent,
              url,
              isVpn: geoData.isVpn,
              isProxy: geoData.isProxy,
              country: geoData.country,
            },
            "low"
          );
        }
      }
    } catch (error) {
      this.logger.warn(
        `Geolocation check failed for IP ${ip}: ${error.message}`
      );
    }
  }

  private async getGeolocationData(ip: string): Promise<any> {
    // Implementação de geolocation (exemplo com serviço externo)
    // Em produção, usar serviço como MaxMind, IP2Location, etc.
    try {
      // Simulação de resposta de geolocation
      return {
        country: "Brazil",
        countryCode: "BR",
        region: "São Paulo",
        city: "São Paulo",
        isp: "Example ISP",
        isVpn: false,
        isProxy: false,
      };
    } catch {
      return null;
    }
  }

  private async handleThreatDetection(
    threatDetection: any,
    ip: string,
    userAgent: string,
    url: string
  ): Promise<void> {
    await this.securityLogger.logSecurityEvent(
      "threat_detected",
      ip,
      {
        userAgent,
        url,
        threatType: threatDetection.type,
        severity: threatDetection.severity,
        details: threatDetection.details,
      },
      threatDetection.severity
    );

    // Ações baseadas na severidade
    if (threatDetection.severity === "critical") {
      throw new ForbiddenException("Access denied - security threat detected");
    }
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

  private getClientIP(req: Request): string {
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

  private sanitizeHeaders(headers: any): any {
    const sanitized: any = {};
    const sensitiveHeaders = ["authorization", "cookie", "x-api-key"];

    for (const [key, value] of Object.entries(headers)) {
      if (sensitiveHeaders.includes(key.toLowerCase())) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  private resetMetrics(): void {
    this.metrics.totalRequests = 0;
    this.metrics.botDetections = 0;
    this.metrics.honeypotHits = 0;
    this.metrics.suspiciousActivity = 0;
    this.metrics.blockedRequests = 0;
    this.metrics.lastReset = new Date();

    this.logger.log("Threat detection metrics reset");
  }

  // Métodos públicos para administração
  getThreatMetrics(): ThreatMetrics {
    return { ...this.metrics };
  }

  addTrustedIP(ip: string): void {
    this.TRUSTED_IPS.add(ip);
    this.logger.log(`Added trusted IP: ${ip}`);
  }

  removeTrustedIP(ip: string): void {
    this.TRUSTED_IPS.delete(ip);
    this.logger.log(`Removed trusted IP: ${ip}`);
  }

  getTrustedIPs(): string[] {
    return Array.from(this.TRUSTED_IPS);
  }

  addBlockedCountry(countryCode: string): void {
    this.BLOCKED_COUNTRIES.add(countryCode);
    this.logger.log(`Added blocked country: ${countryCode}`);
  }

  removeBlockedCountry(countryCode: string): void {
    this.BLOCKED_COUNTRIES.delete(countryCode);
    this.logger.log(`Removed blocked country: ${countryCode}`);
  }

  getBlockedCountries(): string[] {
    return Array.from(this.BLOCKED_COUNTRIES);
  }
}
