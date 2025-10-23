import { Injectable, Logger } from "@nestjs/common";
import { ThreatAnalyzerService as IThreatAnalyzerService } from "../../domain/services/threat-analyzer.service";
import { ThreatDetection } from "../../domain/entities/threat-detection.entity";
import {
  SecurityRule,
  SecurityAction,
  SecuritySeverity,
} from "../../domain/entities/security-rule.entity";
import { IpBlocklistService } from "./ip-blocklist.service";
import { SecurityLoggerService } from "./security-logger.service";

@Injectable()
export class ThreatAnalyzerService implements IThreatAnalyzerService {
  private readonly logger = new Logger(ThreatAnalyzerService.name);
  private securityRules: SecurityRule[] = [];

  constructor(
    private readonly ipBlocklistService: IpBlocklistService,
    private readonly securityLogger: SecurityLoggerService
  ) {
    this.initializeDefaultRules();
  }

  private initializeDefaultRules(): void {
    this.securityRules = [
      SecurityRule.create({
        name: "XSS Attack Detection",
        pattern: /<script|javascript:|on\w+\s*=/i,
        action: SecurityAction.BLOCK,
        severity: SecuritySeverity.HIGH,
        enabled: true,
      }),
      SecurityRule.create({
        name: "SQL Injection Detection",
        pattern:
          /(union|select|insert|update|delete|drop|create|alter|exec)\s/i,
        action: SecurityAction.BLOCK,
        severity: SecuritySeverity.CRITICAL,
        enabled: true,
      }),
      SecurityRule.create({
        name: "Path Traversal Detection",
        pattern: /\.\.[\/\\]/,
        action: SecurityAction.BLOCK,
        severity: SecuritySeverity.HIGH,
        enabled: true,
      }),
      SecurityRule.create({
        name: "Suspicious User Agent",
        pattern: /(sqlmap|nikto|nmap|burp|dirb|gobuster|wfuzz)/i,
        action: SecurityAction.RATE_LIMIT,
        severity: SecuritySeverity.MEDIUM,
        enabled: true,
      }),
      SecurityRule.create({
        name: "Common Attack Patterns",
        pattern: /(eval\(|base64_decode|shell_exec|system\(|passthru\()/i,
        action: SecurityAction.BLOCK,
        severity: SecuritySeverity.CRITICAL,
        enabled: true,
      }),
    ];

    this.logger.log(
      `Inicializadas ${this.securityRules.length} regras de segurança`
    );
  }

  async analyzeThreat(
    ip: string,
    userAgent: string,
    url: string,
    body?: any,
    headers?: any
  ): Promise<ThreatDetection | null> {
    // Verificar se o IP está na blocklist
    if (await this.ipBlocklistService.isBlocked(ip)) {
      const threat = ThreatDetection.create({
        ip,
        userAgent,
        threatType: "blocked_ip",
        severity: SecuritySeverity.HIGH,
        blocked: true,
        requestUrl: url,
        requestBody: JSON.stringify(body || {}),
      });

      await this.securityLogger.logThreat(threat as any);
      return threat;
    }

    // Analisar o conteúdo da requisição
    const content = `${url} ${JSON.stringify(body || {})} ${JSON.stringify(headers || {})}`;

    for (const rule of this.securityRules) {
      if (!rule.isActive()) continue;

      const matches =
        this.checkPattern(content, rule.pattern) ||
        this.checkPattern(userAgent, rule.pattern);

      if (matches) {
        const threat = ThreatDetection.create({
          ip,
          userAgent,
          threatType: rule.name,
          severity: rule.severity,
          blocked: rule.shouldBlock(),
          requestUrl: url,
          requestBody: JSON.stringify(body || {}),
        });

        await this.securityLogger.logThreat(threat as any);

        if (rule.shouldBlock()) {
          // Adicionar IP à blocklist temporária se for uma ameaça crítica
          if (rule.isCritical()) {
            await this.ipBlocklistService.addToBlocklist(
              ip,
              "Automatic block - " + rule.name,
              3600
            ); // 1 hora
          }
          return threat;
        }

        if (rule.action === SecurityAction.RATE_LIMIT) {
          // Aplicar rate limiting rigoroso: adicionar à watchlist e bloquear temporariamente se necessário
          await this.ipBlocklistService.addToWatchlist(ip, rule.name);

          // Verificar quantas violações recentes este IP teve
          const recentViolations = await this.securityLogger.getThreatsByIP(ip);
          const violationsLastHour = recentViolations.filter(
            (log) => log.timestamp > new Date(Date.now() - 60 * 60 * 1000)
          ).length;

          // Se teve mais de 3 violações na última hora, bloquear temporariamente
          if (violationsLastHour >= 3) {
            await this.ipBlocklistService.addToBlocklist(
              ip,
              `Rate limiting: ${violationsLastHour} violations in last hour`,
              1800 // 30 minutos de bloqueio
            );

            this.logger.warn(
              `IP ${ip} bloqueado temporariamente por rate limiting: ${violationsLastHour} violações na última hora`
            );
          }
        }

        return threat;
      }
    }

    return null;
  }

  private checkPattern(content: string, pattern: string | RegExp): boolean {
    if (typeof pattern === "string") {
      return content.toLowerCase().includes(pattern.toLowerCase());
    }
    return pattern.test(content);
  }

  async addCustomRule(rule: {
    name: string;
    pattern: string | RegExp;
    action: "block" | "log" | "rate_limit";
    severity: "low" | "medium" | "high" | "critical";
    enabled?: boolean;
  }): Promise<any> {
    const newRule = SecurityRule.create({
      name: rule.name,
      pattern: rule.pattern,
      action: rule.action as SecurityAction,
      severity: rule.severity as SecuritySeverity,
      enabled: rule.enabled ?? true,
    });

    this.securityRules.push(newRule);
    this.logger.log(`Nova regra de segurança adicionada: ${newRule.name}`);

    return newRule;
  }

  async removeRule(ruleId: string): Promise<boolean> {
    const index = this.securityRules.findIndex((rule) => rule.id === ruleId);
    if (index > -1) {
      const removedRule = this.securityRules.splice(index, 1)[0];
      this.logger.log(`Regra de segurança removida: ${removedRule.name}`);
      return true;
    }
    return false;
  }

  async toggleRule(ruleId: string): Promise<boolean> {
    const ruleIndex = this.securityRules.findIndex(
      (rule) => rule.id === ruleId
    );
    if (ruleIndex > -1) {
      const oldRule = this.securityRules[ruleIndex];
      const toggledRule = oldRule.toggle();
      this.securityRules[ruleIndex] = toggledRule;

      this.logger.log(
        `Regra ${toggledRule.name} ${toggledRule.enabled ? "ativada" : "desativada"}`
      );
      return true;
    }
    return false;
  }

  getRules(): any[] {
    return this.securityRules.map((rule) => ({
      id: rule.id,
      name: rule.name,
      pattern: rule.pattern.toString(),
      action: rule.action,
      severity: rule.severity,
      enabled: rule.enabled,
    }));
  }

  async getSecurityStats(): Promise<any> {
    const stats = await this.securityLogger.getStats();
    const blockedIps = await this.ipBlocklistService.getBlockedIpsCount();
    const watchlistIps = await this.ipBlocklistService.getWatchlistCount();

    return {
      totalThreats: stats.totalThreats,
      blockedRequests: stats.blockedRequests,
      threatsToday: stats.threatsToday,
      blockedIps,
      watchlistIps,
      activeRules: this.securityRules.filter((rule) => rule.isActive()).length,
      totalRules: this.securityRules.length,
    };
  }
}
