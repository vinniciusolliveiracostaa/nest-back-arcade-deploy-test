import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Inject,
} from "@nestjs/common";
import { AnalyzeThreatUseCase } from "../../application/use-cases/analyze-threat.use-case";
import { GetSecurityStatsUseCase } from "../../application/use-cases/get-security-stats.use-case";
import {
  IpBlocklistService,
  BlockedIP,
  WatchlistIP,
} from "../../infrastructure/services/ip-blocklist.service";
import {
  SecurityLoggerService,
  SecurityLogEntry,
} from "../../infrastructure/services/security-logger.service";
import { ThreatAnalyzerService } from "../../infrastructure/services/threat-analyzer.service";
import {
  NotificationService,
  NotificationChannel,
} from "../../domain/services/notification.service";
import { NOTIFICATION_SERVICE_TOKEN } from "../../domain/repositories/tokens";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { RolesGuard } from "../../../auth/presentation/guards/roles.guard";
import { Roles } from "../../../auth/presentation/decorators/roles.decorator";
import { UserRole } from "../../../auth/domain/enums/user-role.enum";

interface AddRuleDto {
  name: string;
  pattern: string;
  action: "block" | "log" | "rate_limit";
  severity: "low" | "medium" | "high" | "critical";
  enabled?: boolean;
}

interface BlockIPDto {
  ip: string;
  reason: string;
  durationSeconds?: number;
}

interface SearchLogsDto {
  ip?: string;
  threatType?: string;
  severity?: string;
  startDate?: string;
  endDate?: string;
  blocked?: boolean;
}

@Controller("security")
@UseGuards(JwtAuthGuard)
export class SecurityController {
  constructor(
    private readonly analyzeThreatUseCase: AnalyzeThreatUseCase,
    private readonly getSecurityStatsUseCase: GetSecurityStatsUseCase,
    private readonly threatAnalyzerService: ThreatAnalyzerService,
    private readonly ipBlocklistService: IpBlocklistService,
    private readonly securityLogger: SecurityLoggerService,
    @Inject(NOTIFICATION_SERVICE_TOKEN)
    private readonly notificationService: NotificationService
  ) {}

  // Dashboard e estatísticas
  @Get("dashboard")
  async getDashboard() {
    const dashboardData = await this.securityLogger.getDashboardData();
    const securityStats = await this.getSecurityStatsUseCase.execute({});

    return {
      ...dashboardData,
      securityStats: securityStats.stats,
    };
  }

  @Get("stats")
  async getStats() {
    const result = await this.getSecurityStatsUseCase.execute({});
    return result.stats;
  }

  // Gerenciamento de regras
  @Get("rules")
  async getRules() {
    return this.threatAnalyzerService.getRules();
  }

  @Post("rules")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async addRule(@Body() addRuleDto: AddRuleDto) {
    // ✅ Validação de regex implementada
    try {
      // Validar se o padrão regex é válido
      new RegExp(addRuleDto.pattern);
    } catch (error) {
      return {
        statusCode: 400,
        message: "Padrão regex inválido",
        error: `Erro na regex: ${error.message}`,
        suggestions: [
          "Verifique a sintaxe da expressão regular",
          "Teste a regex em um validador online",
          "Escape caracteres especiais se necessário",
          "Consulte a documentação de regex do JavaScript",
        ],
      };
    }

    // Validações adicionais de segurança
    const validationResult = this.validateRegexSafety(addRuleDto.pattern);
    if (!validationResult.isValid) {
      return {
        statusCode: 400,
        message: "Padrão regex potencialmente perigoso",
        error: validationResult.reason,
        suggestions: validationResult.suggestions,
      };
    }

    const rule = await this.threatAnalyzerService.addCustomRule({
      name: addRuleDto.name,
      pattern: addRuleDto.pattern,
      action: addRuleDto.action,
      severity: addRuleDto.severity,
      enabled: addRuleDto.enabled ?? true,
    });

    return {
      message: "Regra de segurança adicionada com sucesso",
      rule,
    };
  }

  // ✅ Método de validação de segurança para regex
  private validateRegexSafety(pattern: string): {
    isValid: boolean;
    reason?: string;
    suggestions?: string[];
  } {
    // Detectar padrões potencialmente perigosos que podem causar ReDoS
    const dangerousPatterns = [
      /\(\?\=.*\(\?\=/, // Nested lookaheads
      /\(\?\!.*\(\?\!/, // Nested negative lookaheads
      /\(\?\<\=.*\(\?\<\=/, // Nested lookbehinds
      /\(\?\<\!.*\(\?\<\!/, // Nested negative lookbehinds
      /\(\.\*\)\+/, // Catastrophic backtracking pattern
      /\(\.\+\)\+/, // Catastrophic backtracking pattern
      /\[\.\*\]\+/, // Potential ReDoS
      /\[\.\+\]\+/, // Potential ReDoS
    ];

    for (const dangerousPattern of dangerousPatterns) {
      if (dangerousPattern.test(pattern)) {
        return {
          isValid: false,
          reason:
            "Padrão pode causar ReDoS (Regular Expression Denial of Service)",
          suggestions: [
            "Evite quantificadores aninhados como (.*)+",
            "Use quantificadores possessivos quando possível",
            "Teste a performance da regex com strings longas",
            "Considere usar alternativas mais simples",
          ],
        };
      }
    }

    // Validar comprimento máximo para evitar regexes muito complexas
    if (pattern.length > 500) {
      return {
        isValid: false,
        reason: "Padrão regex muito longo (máximo 500 caracteres)",
        suggestions: [
          "Simplifique a expressão regular",
          "Divida em múltiplas regras menores",
          "Use alternativas mais eficientes",
        ],
      };
    }

    // Detectar loops infinitos potenciais
    if (/\*\*|\+\+|\?\?/.test(pattern)) {
      return {
        isValid: false,
        reason: "Quantificadores consecutivos detectados",
        suggestions: [
          "Evite quantificadores duplos como ** ou ++",
          "Revise a lógica da expressão regular",
          "Use quantificadores únicos apropriados",
        ],
      };
    }

    return { isValid: true };
  }

  @Delete("rules/:ruleId")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeRule(@Param("ruleId") ruleId: string) {
    const removed = await this.threatAnalyzerService.removeRule(ruleId);

    if (!removed) {
      return {
        statusCode: 404,
        message: "Regra não encontrada",
      };
    }

    return {
      message: "Regra removida com sucesso",
    };
  }

  @Post("rules/:ruleId/toggle")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async toggleRule(@Param("ruleId") ruleId: string) {
    const toggled = await this.threatAnalyzerService.toggleRule(ruleId);

    if (!toggled) {
      return {
        statusCode: 404,
        message: "Regra não encontrada",
      };
    }

    return {
      message: "Estado da regra alterado com sucesso",
    };
  }

  // Gerenciamento de IPs
  @Get("blocked-ips")
  async getBlockedIPs(): Promise<BlockedIP[]> {
    return await this.ipBlocklistService.getBlockedIPs();
  }

  @Get("watchlist")
  async getWatchlist(): Promise<WatchlistIP[]> {
    return await this.ipBlocklistService.getWatchlistIPs();
  }

  @Post("block-ip")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async blockIP(@Body() blockIPDto: BlockIPDto) {
    await this.ipBlocklistService.addToBlocklist(
      blockIPDto.ip,
      blockIPDto.reason,
      blockIPDto.durationSeconds
    );

    return {
      message: `IP ${blockIPDto.ip} bloqueado com sucesso`,
    };
  }

  @Delete("blocked-ips/:ip")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async unblockIP(@Param("ip") ip: string) {
    const removed = await this.ipBlocklistService.removeFromBlocklist(ip);

    if (!removed) {
      return {
        statusCode: 404,
        message: "IP não encontrado na lista de bloqueados",
      };
    }

    return {
      message: `IP ${ip} desbloqueado com sucesso`,
    };
  }

  @Delete("blocked-ips")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async clearAllBlocked() {
    const count = await this.ipBlocklistService.clearAllBlocked();

    return {
      message: `${count} IPs removidos da lista de bloqueados`,
    };
  }

  @Delete("watchlist")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async clearWatchlist() {
    const count = await this.ipBlocklistService.clearWatchlist();

    return {
      message: `${count} IPs removidos da watchlist`,
    };
  }

  // Logs e análises
  @Get("logs")
  async getLogs(
    @Query() searchDto: SearchLogsDto,
    @Query("page") page: string = "1",
    @Query("pageSize") pageSize: string = "20"
  ): Promise<{
    logs: SecurityLogEntry[];
    pagination: {
      page: number;
      pageSize: number;
      hasMore: boolean;
    };
  }> {
    const pageNumber = parseInt(page);
    const pageSizeNumber = parseInt(pageSize);

    const criteria: any = {};

    if (searchDto.ip) criteria.ip = searchDto.ip;
    if (searchDto.threatType) criteria.threatType = searchDto.threatType;
    if (searchDto.severity) criteria.severity = searchDto.severity;
    if (searchDto.blocked !== undefined)
      criteria.blocked = searchDto.blocked === true;
    if (searchDto.startDate) criteria.startDate = new Date(searchDto.startDate);
    if (searchDto.endDate) criteria.endDate = new Date(searchDto.endDate);

    // Adicionar paginação aos critérios
    criteria.page = pageNumber;
    criteria.pageSize = pageSizeNumber;

    const logs = await this.securityLogger.searchLogs(criteria);
    const hasMore = logs.length === pageSizeNumber;

    return {
      logs,
      pagination: {
        page: pageNumber,
        pageSize: pageSizeNumber,
        hasMore,
      },
    };
  }

  @Get("logs/recent")
  async getRecentLogs(
    @Query("limit") limit?: string
  ): Promise<SecurityLogEntry[]> {
    const limitNumber = limit ? parseInt(limit, 10) : 100;
    return await this.securityLogger.getRecentThreats(limitNumber);
  }

  @Get("logs/by-ip/:ip")
  async getLogsByIP(@Param("ip") ip: string): Promise<SecurityLogEntry[]> {
    return await this.securityLogger.getThreatsByIP(ip);
  }

  @Get("logs/export")
  async exportLogs(@Query("format") format: "json" | "csv" = "json") {
    const data = await this.securityLogger.exportLogs(format);

    return {
      format,
      data,
      exportedAt: new Date().toISOString(),
    };
  }

  @Delete("logs")
  async clearLogs() {
    const count = await this.securityLogger.clearLogs();

    return {
      message: `${count} logs de segurança removidos`,
    };
  }

  // Análise de IP específico
  @Get("analyze-ip/:ip")
  async analyzeIP(@Param("ip") ip: string): Promise<{
    ip: string;
    status: {
      isBlocked: boolean;
      isInWatchlist: boolean;
      blockedInfo?: BlockedIP;
      watchlistInfo?: WatchlistIP;
    };
    threatHistory: SecurityLogEntry[];
    summary: {
      totalThreats: number;
      severityBreakdown: Record<string, number>;
      typeBreakdown: Record<string, number>;
    };
  }> {
    const [isBlocked, isInWatchlist, threats, blockedIPs, watchlistIPs] =
      await Promise.all([
        this.ipBlocklistService.isBlocked(ip),
        this.ipBlocklistService.isInWatchlist(ip),
        this.securityLogger.getThreatsByIP(ip),
        this.ipBlocklistService.getBlockedIPs(),
        this.ipBlocklistService.getWatchlistIPs(),
      ]);

    const blockedInfo = blockedIPs.find((blocked) => blocked.ip === ip);
    const watchlistInfo = watchlistIPs.find((watched) => watched.ip === ip);

    return {
      ip,
      status: {
        isBlocked,
        isInWatchlist,
        blockedInfo,
        watchlistInfo,
      },
      threatHistory: threats,
      summary: {
        totalThreats: threats.length,
        severityBreakdown: threats.reduce(
          (acc, threat) => {
            acc[threat.severity] = (acc[threat.severity] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        ),
        typeBreakdown: threats.reduce(
          (acc, threat) => {
            acc[threat.threatType] = (acc[threat.threatType] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        ),
      },
    };
  }

  // Health check do sistema de segurança
  @Get("health")
  async getHealthMetrics() {
    const memoryUsage = process.memoryUsage();
    const uptime = process.uptime();

    // Métricas de sistema
    const systemMetrics = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(uptime),
        formatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`,
      },
      memory: {
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(memoryUsage.external / 1024 / 1024)} MB`,
        arrayBuffers: `${Math.round(memoryUsage.arrayBuffers / 1024 / 1024)} MB`,
      },
      environment: process.env.NODE_ENV || "development",
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
    };

    try {
      // Métricas de segurança
      const [blockedIPs, watchlistIPs] = await Promise.all([
        this.ipBlocklistService.getBlockedIPs(),
        this.ipBlocklistService.getWatchlistIPs(),
      ]);

      const securityMetrics = {
        blockedIPs: blockedIPs.length,
        watchlistIPs: watchlistIPs.length,
        threatAnalyzerActive: true,
        lastHealthCheck: new Date().toISOString(),
      };

      return {
        ...systemMetrics,
        security: securityMetrics,
        services: {
          database: "healthy",
          ipBlocklist: "active",
          threatAnalyzer: "active",
          logger: "active",
        },
      };
    } catch (error) {
      return {
        ...systemMetrics,
        status: "degraded",
        error: "Some security services unavailable",
        services: {
          database: "unknown",
          ipBlocklist: "error",
          threatAnalyzer: "error",
          logger: "error",
        },
      };
    }
  }

  // Gerenciamento de notificações
  @Get("notifications/channels")
  async getNotificationChannels(): Promise<NotificationChannel[]> {
    return this.notificationService.getChannels();
  }

  @Post("notifications/channels")
  async addNotificationChannel(@Body() channel: NotificationChannel) {
    this.notificationService.addChannel(channel);
    return {
      message: `Canal de notificação ${channel.type} adicionado com sucesso`,
      channels: this.notificationService.getChannels(),
    };
  }

  @Delete("notifications/channels/:type")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeNotificationChannel(@Param("type") type: string) {
    this.notificationService.removeChannel(type);
    return {
      message: `Canal de notificação ${type} removido com sucesso`,
    };
  }

  @Post("notifications/test")
  async testNotifications() {
    try {
      // Teste usando método específico do serviço
      if ("testNotifications" in this.notificationService) {
        await (this.notificationService as any).testNotifications();
      } else {
        // Fallback: criar um alerta de teste manualmente
        const testAlert = {
          id: "test-" + Date.now(),
          timestamp: new Date(),
          severity: "medium" as const,
          threatType: "Test Alert - Sistema de Notificações",
          ip: "127.0.0.1",
          userAgent: "Security Test Bot",
          message:
            "Este é um alerta de teste enviado pelo endpoint de teste do sistema de notificações",
          details: {
            test: true,
            endpoint: "/security/notifications/test",
            timestamp: new Date().toISOString(),
          },
        };

        await this.notificationService.sendAlert(testAlert);
      }

      return {
        message:
          "Notificação de teste enviada com sucesso para todos os canais ativos",
        timestamp: new Date().toISOString(),
        channels: this.notificationService
          .getChannels()
          .filter((c) => c.enabled),
      };
    } catch (error) {
      return {
        message: "Erro ao enviar notificação de teste",
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get("database/optimization")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async getDatabaseOptimization() {
    return {
      status: "optimization_info",
      recommendations: {
        indexes: [
          {
            table: "User",
            field: "email",
            type: "unique",
            priority: "high",
            reason: "Authentication queries",
            implemented: true,
          },
          {
            table: "Post",
            field: "authorId",
            type: "index",
            priority: "high",
            reason: "User posts lookup",
            implemented: false,
          },
          {
            table: "Post",
            field: "createdAt",
            type: "index",
            priority: "medium",
            reason: "Timeline ordering",
            implemented: false,
          },
          {
            table: "ChatMessage",
            field: ["senderId", "receiverId"],
            type: "composite",
            priority: "high",
            reason: "Message conversations",
            implemented: false,
          },
          {
            table: "Follow",
            field: ["followerId", "followedId"],
            type: "composite",
            priority: "high",
            reason: "Follow relationships",
            implemented: false,
          },
          {
            table: "Notification",
            field: "targetId",
            type: "index",
            priority: "medium",
            reason: "User notifications lookup",
            implemented: false,
          },
        ],
        queries: [
          {
            type: "N+1 Prevention",
            description: "Use Prisma include/select for related data",
            priority: "high",
            examples: [
              "User with posts",
              "Post with comments",
              "Message with sender",
            ],
          },
          {
            type: "Pagination",
            description:
              "Always use cursor-based pagination for large datasets",
            priority: "medium",
            examples: ["Posts timeline", "Message history", "User followers"],
          },
          {
            type: "Caching",
            description: "Cache frequently accessed data",
            priority: "medium",
            examples: ["User profiles", "Popular posts", "System settings"],
          },
        ],
      },
      monitoring: {
        slowQueries: {
          threshold: "500ms",
          alerting: "enabled",
          logLevel: "warn",
        },
        connectionPool: {
          max: 10,
          min: 2,
          idle: "10s",
          acquire: "30s",
        },
      },
      scripts: {
        createIndexes: [
          "CREATE INDEX IF NOT EXISTS idx_post_author ON Post(authorId);",
          "CREATE INDEX IF NOT EXISTS idx_post_created ON Post(createdAt);",
          "CREATE INDEX IF NOT EXISTS idx_message_conversation ON ChatMessage(senderId, receiverId);",
          "CREATE INDEX IF NOT EXISTS idx_follow_relationship ON Follow(followerId, followedId);",
          "CREATE INDEX IF NOT EXISTS idx_notification_target ON Notification(targetId);",
        ],
        analyzeTables: [
          "ANALYZE TABLE User;",
          "ANALYZE TABLE Post;",
          "ANALYZE TABLE ChatMessage;",
          "ANALYZE TABLE Follow;",
          "ANALYZE TABLE Notification;",
        ],
      },
    };
  }
}
