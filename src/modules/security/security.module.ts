import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { ConfigModule } from "@nestjs/config";

// Application Layer
import { AnalyzeThreatUseCase } from "./application/use-cases/analyze-threat.use-case";
import { GetSecurityStatsUseCase } from "./application/use-cases/get-security-stats.use-case";

// Infrastructure Layer
import { ThreatAnalyzerService } from "./infrastructure/services/threat-analyzer.service";
import { IpBlocklistService } from "./infrastructure/services/ip-blocklist.service";
import { SecurityLoggerService } from "./infrastructure/services/security-logger.service";
import { SecurityNotificationService } from "./infrastructure/services/security-notification.service";
import { RateLimitGuard } from "./infrastructure/guards/rate-limit.guard";
import { SecurityMiddleware } from "./infrastructure/middleware/security.middleware";
import { RateLimitingMiddleware } from "./infrastructure/middleware/rate-limiting.middleware";
import { ThreatDetectionMiddleware } from "./infrastructure/middleware/threat-detection.middleware";

// Presentation Layer
import { SecurityController } from "./presentation/controllers/security.controller";

// Domain Tokens
import {
  IP_BLOCKLIST_SERVICE_TOKEN,
  SECURITY_LOGGER_SERVICE_TOKEN,
  THREAT_ANALYZER_SERVICE_TOKEN,
  NOTIFICATION_SERVICE_TOKEN,
} from "./domain/repositories/tokens";

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRoot([
      {
        name: "short",
        ttl: 60000, // 1 minuto
        limit: 10, // 10 requests por minuto por IP
      },
      {
        name: "medium",
        ttl: 900000, // 15 minutos
        limit: 50, // 50 requests por 15 minutos por IP
      },
      {
        name: "long",
        ttl: 3600000, // 1 hora
        limit: 200, // 200 requests por hora por IP
      },
    ]),
  ],
  controllers: [SecurityController],
  providers: [
    // Use Cases
    AnalyzeThreatUseCase,
    GetSecurityStatsUseCase,

    // Service Implementations seguindo Clean Architecture
    {
      provide: IP_BLOCKLIST_SERVICE_TOKEN,
      useClass: IpBlocklistService,
    },
    {
      provide: SECURITY_LOGGER_SERVICE_TOKEN,
      useClass: SecurityLoggerService,
    },
    {
      provide: THREAT_ANALYZER_SERVICE_TOKEN,
      useClass: ThreatAnalyzerService,
    },
    {
      provide: NOTIFICATION_SERVICE_TOKEN,
      useClass: SecurityNotificationService,
    },

    // Infrastructure Services (mantidos para compatibilidade)
    IpBlocklistService,
    SecurityLoggerService,
    ThreatAnalyzerService,
    SecurityNotificationService,
    RateLimitGuard,
    SecurityMiddleware,
    RateLimitingMiddleware,
    ThreatDetectionMiddleware,
  ],
  exports: [
    // Use Cases
    AnalyzeThreatUseCase,
    GetSecurityStatsUseCase,

    // Infrastructure Services
    SecurityMiddleware,
    IpBlocklistService,
    SecurityLoggerService,
    ThreatAnalyzerService,
    SecurityNotificationService,
    RateLimitGuard,
    RateLimitingMiddleware,
    ThreatDetectionMiddleware,

    // Clean Architecture tokens
    IP_BLOCKLIST_SERVICE_TOKEN,
    SECURITY_LOGGER_SERVICE_TOKEN,
    THREAT_ANALYZER_SERVICE_TOKEN,
    NOTIFICATION_SERVICE_TOKEN,
  ],
})
export class SecurityModule {}
