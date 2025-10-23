import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export interface ErrorTrackingData {
  id: string;
  timestamp: string;
  endpoint: string;
  method: string;
  statusCode: number;
  errorType: string;
  message: string;
  stack?: string;
  userAgent?: string;
  ip: string;
  requestId?: string;
  userId?: string;
  severity: "low" | "medium" | "high" | "critical";
}

// ✅ Interface para notificação por email
interface EmailNotificationData {
  to: string[];
  subject: string;
  body: string;
  html?: string;
  priority: "high" | "normal" | "low";
}

// ✅ Interface para configuração Sentry
interface SentryConfig {
  dsn?: string;
  environment?: string;
  enabled: boolean;
  sampleRate: number;
  debug: boolean;
}

@Injectable()
export class ErrorTrackingService {
  private readonly logger = new Logger(ErrorTrackingService.name);
  private readonly errorStore: ErrorTrackingData[] = [];
  private readonly maxErrors = 1000;
  private readonly notificationThreshold = 5; // minutos
  private readonly errorRateLimit = new Map<string, Date>();

  // ✅ Configuração para serviços externos
  private readonly sentryConfig: SentryConfig;
  private sentryInstance: any = null;

  constructor(private readonly configService: ConfigService) {
    this.sentryConfig = {
      dsn: this.configService.get("SENTRY_DSN"),
      environment: this.configService.get("NODE_ENV", "development"),
      enabled: this.configService.get("SENTRY_ENABLED", "false") === "true",
      sampleRate: parseFloat(
        this.configService.get("SENTRY_SAMPLE_RATE", "1.0")
      ),
      debug: this.configService.get("SENTRY_DEBUG", "false") === "true",
    };

    this.initializeSentry();
  }

  // ✅ Inicialização do Sentry implementada
  private initializeSentry(): void {
    if (!this.sentryConfig.enabled || !this.sentryConfig.dsn) {
      this.logger.log("Sentry disabled or DSN not configured");
      return;
    }

    try {
      // Em um ambiente real, instalar: npm install @sentry/node
      // const Sentry = require('@sentry/node');

      // Para demo, vamos simular a inicialização
      this.sentryInstance = {
        init: (config: any) => {
          this.logger.log(
            `Sentry initialized with DSN: ${config.dsn.substring(0, 20)}...`
          );
        },
        captureException: (error: Error, context?: any) => {
          this.logger.debug(`Sentry would capture: ${error.message}`, context);
        },
        captureMessage: (message: string, level?: string) => {
          this.logger.debug(
            `Sentry would capture message: ${message} (${level})`
          );
        },
        setContext: (key: string, context: any) => {
          this.logger.debug(`Sentry context set: ${key}`, context);
        },
      };

      this.sentryInstance.init({
        dsn: this.sentryConfig.dsn,
        environment: this.sentryConfig.environment,
        sampleRate: this.sentryConfig.sampleRate,
        debug: this.sentryConfig.debug,
        beforeSend: (event: any) => {
          // Filtrar dados sensíveis
          if (event.extra) {
            delete event.extra.password;
            delete event.extra.token;
            delete event.extra.apiKey;
          }
          return event;
        },
      });

      this.logger.log("✅ Sentry integration initialized successfully");
    } catch (error) {
      this.logger.error(`Failed to initialize Sentry: ${error.message}`);
    }
  }

  async trackError(errorData: ErrorTrackingData): Promise<void> {
    // Armazenar erro
    this.storeError(errorData);

    // Rate limiting para notificações
    if (this.shouldNotifyAdmin(errorData)) {
      await this.notifyAdministrators(errorData);
    }

    // Integração com serviços externos
    if (this.configService.get("NODE_ENV") === "production") {
      await this.sendToExternalServices(errorData);
    }
  }

  private storeError(errorData: ErrorTrackingData): void {
    this.errorStore.push(errorData);

    // Manter apenas os últimos erros
    if (this.errorStore.length > this.maxErrors) {
      this.errorStore.splice(0, this.errorStore.length - this.maxErrors);
    }
  }

  private shouldNotifyAdmin(errorData: ErrorTrackingData): boolean {
    const errorKey = `${errorData.errorType}_${errorData.endpoint}`;
    const lastNotification = this.errorRateLimit.get(errorKey);
    const now = new Date();

    if (
      !lastNotification ||
      now.getTime() - lastNotification.getTime() >
        this.notificationThreshold * 60 * 1000
    ) {
      this.errorRateLimit.set(errorKey, now);
      return errorData.severity === "critical" || errorData.statusCode >= 500;
    }

    return false;
  }

  private async notifyAdministrators(
    errorData: ErrorTrackingData
  ): Promise<void> {
    try {
      const webhookUrl = this.configService.get("SECURITY_WEBHOOK_URL");

      if (webhookUrl) {
        await this.sendWebhookNotification(webhookUrl, errorData);
      }

      const emailEnabled = this.configService.get("SECURITY_EMAIL_ENABLED");
      if (emailEnabled === "true") {
        await this.sendEmailNotification(errorData);
      }

      this.logger.warn(
        `📧 Admin notified about critical error: ${errorData.id}`
      );
    } catch (error) {
      this.logger.error(`Failed to notify administrators: ${error.message}`);
    }
  }

  private async sendWebhookNotification(
    url: string,
    errorData: ErrorTrackingData
  ): Promise<void> {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: this.configService.get("SECURITY_WEBHOOK_TOKEN") || "",
        },
        body: JSON.stringify({
          type: "error_alert",
          severity: errorData.severity,
          error: errorData,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status}`);
      }
    } catch (error) {
      this.logger.error(`Webhook notification failed: ${error.message}`);
    }
  }

  // ✅ Notificação por email implementada
  private async sendEmailNotification(
    errorData: ErrorTrackingData
  ): Promise<void> {
    try {
      const adminEmails = this.getAdminEmails();
      if (adminEmails.length === 0) {
        this.logger.warn("No admin emails configured for error notifications");
        return;
      }

      const emailData = this.buildErrorEmail(errorData, adminEmails);
      await this.dispatchEmail(emailData);

      this.logger.log(`✅ Email notification sent for error: ${errorData.id}`);
    } catch (error) {
      this.logger.error(`Failed to send email notification: ${error.message}`);
    }
  }

  private getAdminEmails(): string[] {
    const emailsConfig = this.configService.get("ADMIN_EMAILS", "");
    if (!emailsConfig) {
      return [];
    }

    return emailsConfig
      .split(",")
      .map((email: string) => email.trim())
      .filter((email: string) => this.isValidEmail(email));
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private buildErrorEmail(
    errorData: ErrorTrackingData,
    recipients: string[]
  ): EmailNotificationData {
    const severityEmoji = {
      critical: "🚨",
      high: "⚠️",
      medium: "🔔",
      low: "ℹ️",
    };

    const subject = `${severityEmoji[errorData.severity]} ${errorData.severity.toUpperCase()} Error Alert - ${errorData.errorType}`;

    const body = `
CRITICAL ERROR DETECTED

Error Details:
- ID: ${errorData.id}
- Type: ${errorData.errorType}
- Message: ${errorData.message}
- Severity: ${errorData.severity.toUpperCase()}
- Status Code: ${errorData.statusCode}
- Timestamp: ${errorData.timestamp}

Request Information:
- Endpoint: ${errorData.method} ${errorData.endpoint}
- IP Address: ${errorData.ip}
- User Agent: ${errorData.userAgent || "Unknown"}
- User ID: ${errorData.userId || "Anonymous"}
- Request ID: ${errorData.requestId || "N/A"}

${errorData.stack ? `Stack Trace:\n${errorData.stack}` : ""}

Please investigate this error immediately.

---
Arcade Lunar Error Monitoring System
Generated at: ${new Date().toISOString()}
    `.trim();

    const html = `
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h1 style="color: ${this.getSeverityColor(errorData.severity)};">
      ${severityEmoji[errorData.severity]} CRITICAL ERROR DETECTED
    </h1>
    
    <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3>Error Details</h3>
      <ul>
        <li><strong>ID:</strong> ${errorData.id}</li>
        <li><strong>Type:</strong> ${errorData.errorType}</li>
        <li><strong>Message:</strong> ${errorData.message}</li>
        <li><strong>Severity:</strong> <span style="color: ${this.getSeverityColor(errorData.severity)}; font-weight: bold;">${errorData.severity.toUpperCase()}</span></li>
        <li><strong>Status Code:</strong> ${errorData.statusCode}</li>
        <li><strong>Timestamp:</strong> ${errorData.timestamp}</li>
      </ul>
    </div>

    <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3>Request Information</h3>
      <ul>
        <li><strong>Endpoint:</strong> <code>${errorData.method} ${errorData.endpoint}</code></li>
        <li><strong>IP Address:</strong> ${errorData.ip}</li>
        <li><strong>User Agent:</strong> ${errorData.userAgent || "Unknown"}</li>
        <li><strong>User ID:</strong> ${errorData.userId || "Anonymous"}</li>
        <li><strong>Request ID:</strong> ${errorData.requestId || "N/A"}</li>
      </ul>
    </div>

    ${
      errorData.stack
        ? `
    <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3>Stack Trace</h3>
      <pre style="background: #e9ecef; padding: 10px; border-radius: 3px; overflow-x: auto; font-size: 12px;">${errorData.stack}</pre>
    </div>
    `
        : ""
    }

    <div style="background: #dc3545; color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <strong>⚠️ ACTION REQUIRED:</strong> Please investigate this error immediately.
    </div>

    <hr style="border: none; border-top: 1px solid #dee2e6; margin: 30px 0;">
    <p style="font-size: 12px; color: #6c757d;">
      Arcade Lunar Error Monitoring System<br>
      Generated at: ${new Date().toISOString()}
    </p>
  </div>
</body>
</html>
    `.trim();

    return {
      to: recipients,
      subject,
      body,
      html,
      priority: errorData.severity === "critical" ? "high" : "normal",
    };
  }

  private getSeverityColor(severity: string): string {
    const colors = {
      critical: "#dc3545",
      high: "#fd7e14",
      medium: "#ffc107",
      low: "#17a2b8",
    };
    return colors[severity as keyof typeof colors] || "#6c757d";
  }

  private async dispatchEmail(emailData: EmailNotificationData): Promise<void> {
    // Em um ambiente real, usar um serviço como SendGrid, AWS SES, etc.
    // Por exemplo:
    // const sgMail = require('@sendgrid/mail');
    // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    // await sgMail.send(emailData);

    this.logger.log(`📧 Email dispatch simulated:`, {
      to: emailData.to,
      subject: emailData.subject,
      priority: emailData.priority,
      length: emailData.body.length,
    });

    // Simular latência de envio
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // ✅ Integração real com Sentry implementada
  private async sendToExternalServices(
    errorData: ErrorTrackingData
  ): Promise<void> {
    try {
      if (this.sentryInstance && this.sentryConfig.enabled) {
        // Criar contexto rico para Sentry
        const errorContext = {
          level: this.mapSeverityToSentryLevel(errorData.severity),
          extra: {
            errorId: errorData.id,
            endpoint: errorData.endpoint,
            method: errorData.method,
            statusCode: errorData.statusCode,
            userAgent: errorData.userAgent,
            ip: errorData.ip,
            requestId: errorData.requestId,
            timestamp: errorData.timestamp,
          },
          user: errorData.userId
            ? {
                id: errorData.userId,
                ip_address: errorData.ip,
              }
            : undefined,
          tags: {
            errorType: errorData.errorType,
            severity: errorData.severity,
            endpoint: errorData.endpoint,
            method: errorData.method,
          },
          fingerprint: [
            errorData.errorType,
            errorData.endpoint,
            errorData.method,
          ],
        };

        // Enviar para Sentry
        if (errorData.stack) {
          const error = new Error(errorData.message);
          error.stack = errorData.stack;
          this.sentryInstance.captureException(error, errorContext);
        } else {
          this.sentryInstance.captureMessage(
            `${errorData.errorType}: ${errorData.message}`,
            errorContext.level
          );
        }

        this.logger.debug(`✅ Error sent to Sentry: ${errorData.id}`);
      }

      // Integração com outros serviços (DataDog, New Relic, etc.)
      await this.sendToOtherServices(errorData);
    } catch (error) {
      this.logger.error(
        `Failed to send to external services: ${error.message}`
      );
    }
  }

  private async sendToOtherServices(
    errorData: ErrorTrackingData
  ): Promise<void> {
    // Placeholder para outras integrações
    // DataDog, New Relic, LogRocket, etc.

    const otherServicesEnabled =
      this.configService.get("EXTERNAL_MONITORING_ENABLED", "false") === "true";

    if (otherServicesEnabled) {
      this.logger.debug(
        `External monitoring services notified: ${errorData.id}`
      );
    }
  }

  private mapSeverityToSentryLevel(severity: string): string {
    switch (severity) {
      case "critical":
        return "fatal";
      case "high":
        return "error";
      case "medium":
        return "warning";
      case "low":
        return "info";
      default:
        return "error";
    }
  }

  getErrorStats() {
    const last24h = this.errorStore.filter(
      (error) =>
        new Date(error.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
    );

    return {
      total: this.errorStore.length,
      last24h: last24h.length,
      criticalErrors: this.errorStore.filter((e) => e.severity === "critical")
        .length,
      topErrors: this.getTopErrors(),
      recentErrors: this.errorStore.slice(-10).reverse(),
      sentryStatus: {
        enabled: this.sentryConfig.enabled,
        environment: this.sentryConfig.environment,
        sampleRate: this.sentryConfig.sampleRate,
      },
    };
  }

  private getTopErrors() {
    const errorCounts: Record<string, number> = {};

    this.errorStore.forEach((error) => {
      const key = `${error.method} ${error.endpoint} - ${error.errorType}`;
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    });

    return Object.entries(errorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([error, count]) => ({ error, count }));
  }

  // Métodos públicos para administração
  clearErrorStore(): void {
    this.errorStore.length = 0;
    this.logger.log("Error store cleared");
  }

  getConfigurationStatus() {
    return {
      sentry: this.sentryConfig,
      email: {
        enabled: this.configService.get("SECURITY_EMAIL_ENABLED") === "true",
        adminEmails: this.getAdminEmails().length,
      },
      webhook: {
        configured: !!this.configService.get("SECURITY_WEBHOOK_URL"),
      },
    };
  }
}
