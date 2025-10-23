import { Injectable, Logger, Inject } from "@nestjs/common";
import type { ThreatDetection } from "../../domain/entities/threat-detection.entity";
import {
  NotificationService,
  SecurityAlert,
} from "../../domain/services/notification.service";
import { NOTIFICATION_SERVICE_TOKEN } from "../../domain/repositories/tokens";

export interface SecurityLogEntry {
  id: string;
  timestamp: Date;
  ip: string;
  userAgent: string;
  url?: string;
  method?: string;
  threatType: string;
  severity: "low" | "medium" | "high" | "critical";
  blocked: boolean;
  details?: any;
}

export interface SecurityStats {
  totalThreats: number;
  blockedRequests: number;
  threatsToday: number;
  threatsByType: Record<string, number>;
  threatsBySeverity: Record<string, number>;
  topAttackerIPs: Array<{ ip: string; count: number }>;
}

@Injectable()
export class SecurityLoggerService {
  private readonly logger = new Logger(SecurityLoggerService.name);
  private securityLogs: SecurityLogEntry[] = [];
  private readonly maxLogEntries = 10000; // Manter apenas os últimos 10k logs em memória

  constructor(
    @Inject(NOTIFICATION_SERVICE_TOKEN)
    private readonly notificationService: NotificationService
  ) {
    // Limpar logs antigos a cada 6 horas
    setInterval(() => this.cleanupOldLogs(), 6 * 60 * 60 * 1000);
  }

  async logThreat(
    threat: ThreatDetection,
    additionalDetails?: any
  ): Promise<void> {
    const logEntry: SecurityLogEntry = {
      id: this.generateLogId(),
      timestamp: threat.timestamp,
      ip: threat.ip,
      userAgent: threat.userAgent,
      threatType: threat.threatType,
      severity: threat.severity,
      blocked: threat.blocked,
      details: additionalDetails,
    };

    this.securityLogs.push(logEntry);

    // Manter apenas os logs mais recentes
    if (this.securityLogs.length > this.maxLogEntries) {
      this.securityLogs = this.securityLogs.slice(-this.maxLogEntries);
    }

    // Log baseado na severidade
    const logMessage = `AMEAÇA DETECTADA - ${threat.threatType} | IP: ${threat.ip} | Severidade: ${threat.severity} | Bloqueado: ${threat.blocked}`;

    switch (threat.severity) {
      case "critical":
        this.logger.error(logMessage);
        break;
      case "high":
        this.logger.warn(logMessage);
        break;
      case "medium":
        this.logger.warn(logMessage);
        break;
      case "low":
        this.logger.log(logMessage);
        break;
    }

    // Enviar alertas para ameaças críticas (implementar conforme necessário)
    if (threat.severity === "critical") {
      await this.sendCriticalThreatAlert(logEntry);
    }
  }

  async logSecurityEvent(
    eventType: string,
    ip: string,
    details: any,
    severity: "low" | "medium" | "high" | "critical" = "medium"
  ): Promise<void> {
    const logEntry: SecurityLogEntry = {
      id: this.generateLogId(),
      timestamp: new Date(),
      ip,
      userAgent: details.userAgent || "unknown",
      threatType: eventType,
      severity,
      blocked: false,
      details,
    };

    this.securityLogs.push(logEntry);

    if (this.securityLogs.length > this.maxLogEntries) {
      this.securityLogs = this.securityLogs.slice(-this.maxLogEntries);
    }

    this.logger.log(
      `EVENTO DE SEGURANÇA - ${eventType} | IP: ${ip} | Severidade: ${severity}`
    );
  }

  async getRecentThreats(limit: number = 100): Promise<SecurityLogEntry[]> {
    return this.securityLogs
      .slice(-limit)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async getThreatsByIP(ip: string): Promise<SecurityLogEntry[]> {
    return this.securityLogs
      .filter((log) => log.ip === ip)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async getStats(): Promise<SecurityStats> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const threatsByType: Record<string, number> = {};
    const threatsBySeverity: Record<string, number> = {};
    const ipCounts: Record<string, number> = {};

    let blockedRequests = 0;
    let threatsToday = 0;

    for (const log of this.securityLogs) {
      // Contadores gerais
      threatsByType[log.threatType] = (threatsByType[log.threatType] || 0) + 1;
      threatsBySeverity[log.severity] =
        (threatsBySeverity[log.severity] || 0) + 1;
      ipCounts[log.ip] = (ipCounts[log.ip] || 0) + 1;

      if (log.blocked) {
        blockedRequests++;
      }

      if (log.timestamp >= today) {
        threatsToday++;
      }
    }

    // Top 10 IPs atacantes
    const topAttackerIPs = Object.entries(ipCounts)
      .map(([ip, count]) => ({ ip, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalThreats: this.securityLogs.length,
      blockedRequests,
      threatsToday,
      threatsByType,
      threatsBySeverity,
      topAttackerIPs,
    };
  }

  async searchLogs(criteria: {
    ip?: string;
    threatType?: string;
    severity?: string;
    startDate?: Date;
    endDate?: Date;
    blocked?: boolean;
  }): Promise<SecurityLogEntry[]> {
    return this.securityLogs
      .filter((log) => {
        if (criteria.ip && log.ip !== criteria.ip) return false;
        if (
          criteria.threatType &&
          !log.threatType
            .toLowerCase()
            .includes(criteria.threatType.toLowerCase())
        )
          return false;
        if (criteria.severity && log.severity !== criteria.severity)
          return false;
        if (criteria.blocked !== undefined && log.blocked !== criteria.blocked)
          return false;
        if (criteria.startDate && log.timestamp < criteria.startDate)
          return false;
        if (criteria.endDate && log.timestamp > criteria.endDate) return false;
        return true;
      })
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async exportLogs(format: "json" | "csv" = "json"): Promise<string> {
    if (format === "csv") {
      const headers = [
        "ID",
        "Timestamp",
        "IP",
        "User Agent",
        "Threat Type",
        "Severity",
        "Blocked",
        "Details",
      ];
      const csvRows = [
        headers.join(","),
        ...this.securityLogs.map((log) =>
          [
            log.id,
            log.timestamp.toISOString(),
            log.ip,
            `"${log.userAgent}"`,
            log.threatType,
            log.severity,
            log.blocked,
            `"${JSON.stringify(log.details || {})}"`,
          ].join(",")
        ),
      ];
      return csvRows.join("\n");
    }

    return JSON.stringify(this.securityLogs, null, 2);
  }

  async clearLogs(): Promise<number> {
    const count = this.securityLogs.length;
    this.securityLogs = [];
    this.logger.warn(`Logs de segurança limpos (${count} entradas removidas)`);
    return count;
  }

  private generateLogId(): string {
    return `sec_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private cleanupOldLogs(): void {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const initialCount = this.securityLogs.length;

    this.securityLogs = this.securityLogs.filter(
      (log) => log.timestamp > thirtyDaysAgo
    );

    const removedCount = initialCount - this.securityLogs.length;
    if (removedCount > 0) {
      this.logger.log(
        `Limpeza de logs: ${removedCount} entradas antigas removidas`
      );
    }
  }

  private async sendCriticalThreatAlert(
    logEntry: SecurityLogEntry
  ): Promise<void> {
    try {
      // Criar alerta estruturado para o sistema de notificações
      const alert: SecurityAlert = {
        id: logEntry.id,
        timestamp: logEntry.timestamp,
        severity: logEntry.severity,
        threatType: logEntry.threatType,
        ip: logEntry.ip,
        userAgent: logEntry.userAgent,
        message: this.formatThreatMessage(logEntry),
        details: {
          url: logEntry.url,
          method: logEntry.method,
          blocked: logEntry.blocked,
          ...logEntry.details,
        },
      };

      // Enviar através do sistema de notificações
      await this.notificationService.sendAlert(alert);

      this.logger.log(
        `Alerta crítico enviado para todos os canais configurados: ${logEntry.threatType}`
      );
    } catch (error) {
      this.logger.error(
        "Falha ao enviar alerta crítico via sistema de notificações:",
        error
      );

      // Fallback para log no console se o sistema de notificações falhar
      this.logger.error(
        `🚨 ALERTA CRÍTICO (FALLBACK): ${logEntry.threatType} detectado do IP ${logEntry.ip}`
      );
    }
  }

  private formatThreatMessage(logEntry: SecurityLogEntry): string {
    const baseMessage = `Ameaça ${logEntry.severity} detectada: ${logEntry.threatType}`;
    const details = [];

    if (logEntry.url) details.push(`URL: ${logEntry.url}`);
    if (logEntry.method) details.push(`Método: ${logEntry.method}`);
    if (logEntry.blocked) details.push("Requisição foi BLOQUEADA");

    return details.length > 0
      ? `${baseMessage}. ${details.join(", ")}`
      : baseMessage;
  }

  async getDashboardData(): Promise<any> {
    const stats = await this.getStats();
    const recentThreats = await this.getRecentThreats(20);

    // Dados para gráficos (últimos 7 dias)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split("T")[0];
    });

    const threatsByDay = last7Days.map((day) => {
      const dayStart = new Date(day);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const threatsCount = this.securityLogs.filter(
        (log) => log.timestamp >= dayStart && log.timestamp <= dayEnd
      ).length;

      return { date: day, threats: threatsCount };
    });

    return {
      stats,
      recentThreats,
      threatsByDay,
      severityDistribution: stats.threatsBySeverity,
      typeDistribution: stats.threatsByType,
    };
  }
}
