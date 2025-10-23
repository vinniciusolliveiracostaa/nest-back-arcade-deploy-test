import { Injectable, Logger } from "@nestjs/common";
import {
  NotificationService as INotificationService,
  NotificationChannel,
  SecurityAlert,
} from "../../domain/services/notification.service";
import { WebhookDeliveryError } from "../../domain/errors/security.errors";

@Injectable()
export class SecurityNotificationService implements INotificationService {
  private readonly logger = new Logger(SecurityNotificationService.name);
  private channels: NotificationChannel[] = [];

  constructor() {
    // Inicializar com canal console habilitado por padrão
    this.addChannel({
      type: "console",
      enabled: true,
      config: {},
    });

    // Adicionar webhook se configurado
    if (process.env.SECURITY_WEBHOOK_URL) {
      this.addChannel({
        type: "webhook",
        enabled: true,
        config: {
          url: process.env.SECURITY_WEBHOOK_URL,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: process.env.SECURITY_WEBHOOK_TOKEN || "",
          },
        },
      });
    }

    // Adicionar email se configurado
    if (process.env.SECURITY_EMAIL_ENABLED === "true") {
      this.addChannel({
        type: "email",
        enabled: true,
        config: {
          to: process.env.SECURITY_EMAIL_TO || "admin@arcade-lunar.com",
          from: process.env.SECURITY_EMAIL_FROM || "security@arcade-lunar.com",
        },
      });
    }
  }

  async sendAlert(alert: SecurityAlert): Promise<void> {
    const enabledChannels = this.channels.filter((c) => c.enabled);

    if (enabledChannels.length === 0) {
      this.logger.warn(
        "Nenhum canal de notificação ativo para alerta de segurança"
      );
      return;
    }

    // Enviar para todos os canais ativos
    const promises = enabledChannels.map((channel) =>
      this.sendToChannel(alert, channel)
    );

    try {
      await Promise.allSettled(promises);
      this.logger.log(
        `Alerta de segurança enviado para ${enabledChannels.length} canais`
      );
    } catch (error) {
      this.logger.error("Erro ao enviar alertas de segurança:", error);
    }
  }

  private async sendToChannel(
    alert: SecurityAlert,
    channel: NotificationChannel
  ): Promise<void> {
    try {
      switch (channel.type) {
        case "console":
          await this.sendConsoleAlert(alert);
          break;
        case "webhook":
          await this.sendWebhookAlert(alert, channel.config);
          break;
        case "email":
          await this.sendEmailAlert(alert, channel.config);
          break;
        case "slack":
          await this.sendSlackAlert(alert, channel.config);
          break;
        case "discord":
          await this.sendDiscordAlert(alert, channel.config);
          break;
        default:
          this.logger.warn(`Tipo de canal não suportado: ${channel.type}`);
      }
    } catch (error) {
      this.logger.error(`Erro ao enviar alerta via ${channel.type}:`, error);
    }
  }

  private async sendConsoleAlert(alert: SecurityAlert): Promise<void> {
    const emoji = this.getSeverityEmoji(alert.severity);
    const message =
      `${emoji} ALERTA DE SEGURANÇA ${emoji}\n` +
      `Severidade: ${alert.severity.toUpperCase()}\n` +
      `Tipo: ${alert.threatType}\n` +
      `IP: ${alert.ip}\n` +
      `Horário: ${alert.timestamp.toISOString()}\n` +
      `Mensagem: ${alert.message}`;

    if (alert.severity === "critical") {
      this.logger.error(message);
    } else if (alert.severity === "high") {
      this.logger.warn(message);
    } else {
      this.logger.log(message);
    }
  }

  private async sendWebhookAlert(
    alert: SecurityAlert,
    config: any
  ): Promise<void> {
    const payload = {
      alert_type: "security_threat",
      severity: alert.severity,
      threat_type: alert.threatType,
      ip: alert.ip,
      timestamp: alert.timestamp.toISOString(),
      message: alert.message,
      user_agent: alert.userAgent,
      details: alert.details,
    };

    const response = await fetch(config.url, {
      method: config.method || "POST",
      headers: config.headers || { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new WebhookDeliveryError(
        config.url,
        response.status,
        response.statusText
      );
    }

    this.logger.log(`Alerta enviado via webhook para ${config.url}`);
  }

  private async sendEmailAlert(
    alert: SecurityAlert,
    config: any
  ): Promise<void> {
    // Implementação básica de email - poderia usar nodemailer, sendgrid, etc.
    this.logger.log(`[EMAIL SIMULADO] Para: ${config.to}`);
    this.logger.log(
      `[EMAIL SIMULADO] Assunto: 🚨 Alerta de Segurança - ${alert.threatType}`
    );
    this.logger.log(
      `[EMAIL SIMULADO] Corpo: Ameaça ${alert.severity} detectada do IP ${alert.ip}`
    );

    // Em produção, aqui seria a implementação real do envio de email
    // await this.emailService.send({
    //   to: config.to,
    //   subject: `🚨 Alerta de Segurança - ${alert.threatType}`,
    //   html: this.generateEmailTemplate(alert)
    // });
  }

  private async sendSlackAlert(
    alert: SecurityAlert,
    config: any
  ): Promise<void> {
    const slackPayload = {
      text: `🚨 Alerta de Segurança`,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text:
              `*Ameaça ${alert.severity.toUpperCase()} detectada*\n` +
              `*Tipo:* ${alert.threatType}\n` +
              `*IP:* ${alert.ip}\n` +
              `*Horário:* ${alert.timestamp.toISOString()}`,
          },
        },
      ],
    };

    const response = await fetch(config.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(slackPayload),
    });

    if (!response.ok) {
      throw new WebhookDeliveryError(
        config.webhookUrl,
        response.status,
        response.statusText
      );
    }
  }

  private async sendDiscordAlert(
    alert: SecurityAlert,
    config: any
  ): Promise<void> {
    const discordPayload = {
      embeds: [
        {
          title: "🚨 Alerta de Segurança",
          color: this.getSeverityColor(alert.severity),
          fields: [
            {
              name: "Severidade",
              value: alert.severity.toUpperCase(),
              inline: true,
            },
            { name: "Tipo", value: alert.threatType, inline: true },
            { name: "IP", value: alert.ip, inline: true },
            {
              name: "Horário",
              value: alert.timestamp.toISOString(),
              inline: false,
            },
            { name: "Mensagem", value: alert.message, inline: false },
          ],
          timestamp: alert.timestamp.toISOString(),
        },
      ],
    };

    const response = await fetch(config.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(discordPayload),
    });

    if (!response.ok) {
      throw new WebhookDeliveryError(
        config.webhookUrl,
        response.status,
        response.statusText
      );
    }
  }

  private getSeverityEmoji(severity: string): string {
    switch (severity) {
      case "critical":
        return "🔴";
      case "high":
        return "🟠";
      case "medium":
        return "🟡";
      case "low":
        return "🟢";
      default:
        return "⚪";
    }
  }

  private getSeverityColor(severity: string): number {
    switch (severity) {
      case "critical":
        return 0xff0000; // Vermelho
      case "high":
        return 0xff8c00; // Laranja
      case "medium":
        return 0xffd700; // Amarelo
      case "low":
        return 0x00ff00; // Verde
      default:
        return 0x808080; // Cinza
    }
  }

  addChannel(channel: NotificationChannel): void {
    // Remover canal existente do mesmo tipo se houver
    this.removeChannel(channel.type);
    this.channels.push(channel);
    this.logger.log(`Canal de notificação ${channel.type} adicionado`);
  }

  removeChannel(type: string): void {
    const initialLength = this.channels.length;
    this.channels = this.channels.filter((c) => c.type !== type);
    if (this.channels.length < initialLength) {
      this.logger.log(`Canal de notificação ${type} removido`);
    }
  }

  getChannels(): NotificationChannel[] {
    return [...this.channels];
  }

  // Método para testar notificações
  async testNotifications(): Promise<void> {
    const testAlert: SecurityAlert = {
      id: "test-" + Date.now(),
      timestamp: new Date(),
      severity: "medium",
      threatType: "Test Alert",
      ip: "127.0.0.1",
      userAgent: "Test User Agent",
      message: "Este é um alerta de teste do sistema de notificações",
      details: { test: true },
    };

    await this.sendAlert(testAlert);
  }
}
