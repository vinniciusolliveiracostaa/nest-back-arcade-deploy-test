import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class ThreatDetectionError extends DomainError {
  constructor(threatType: string, details?: string) {
    const message = details
      ? `Ameaça detectada: ${threatType}. ${details}`
      : `Ameaça detectada: ${threatType}`;
    super(message);
    this.name = "ThreatDetectionError";
  }
}

export class SecurityRuleError extends DomainError {
  constructor(operation: string, ruleName: string, reason?: string) {
    const message = reason
      ? `Erro na regra de segurança '${ruleName}' durante ${operation}: ${reason}`
      : `Erro na regra de segurança '${ruleName}' durante ${operation}`;
    super(message);
    this.name = "SecurityRuleError";
  }
}

export class IpBlocklistError extends DomainError {
  constructor(operation: string, ip: string, reason?: string) {
    const message = reason
      ? `Erro na operação '${operation}' para IP ${ip}: ${reason}`
      : `Erro na operação '${operation}' para IP ${ip}`;
    super(message);
    this.name = "IpBlocklistError";
  }
}

export class NotificationChannelError extends DomainError {
  constructor(channelType: string, operation: string, details?: string) {
    const message = details
      ? `Erro no canal de notificação '${channelType}' durante ${operation}: ${details}`
      : `Erro no canal de notificação '${channelType}' durante ${operation}`;
    super(message);
    this.name = "NotificationChannelError";
  }
}

export class WebhookDeliveryError extends DomainError {
  constructor(url: string, statusCode: number, statusText?: string) {
    const message = statusText
      ? `Falha na entrega do webhook para ${url}: ${statusCode} ${statusText}`
      : `Falha na entrega do webhook para ${url}: ${statusCode}`;
    super(message);
    this.name = "WebhookDeliveryError";
  }
}

export class SecurityConfigurationError extends DomainError {
  constructor(component: string, issue: string) {
    super(`Erro de configuração de segurança em ${component}: ${issue}`);
    this.name = "SecurityConfigurationError";
  }
}
