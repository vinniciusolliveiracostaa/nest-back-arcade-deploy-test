import {
  DomainError,
  ErrorCode,
  ErrorSeverity,
  ErrorContext,
} from "../../../../shared/domain/errors/domain.error";

export class EmailVerificationError extends DomainError {
  // ✅ Códigos, contexto e retry implementados
  constructor(email: string, cause?: string, context?: ErrorContext) {
    const message = cause
      ? `Erro ao enviar e-mail de verificação para ${email}: ${cause}`
      : `Erro ao enviar e-mail de verificação para ${email}`;

    const errorContext: ErrorContext = {
      entityType: "email_verification",
      entityId: email,
      operation: "send_verification_email",
      timestamp: new Date().toISOString(),
      metadata: {
        email,
        cause,
        canRetry: true,
        retryAfterMs: 30000, // 30 segundos
        ...context?.metadata,
      },
      ...context,
    };

    super(
      message,
      errorContext,
      ErrorCode.EMAIL_VERIFICATION_FAILED,
      ErrorSeverity.MEDIUM
    );
    this.name = "EmailVerificationError";
  }

  canRetry(): boolean {
    return true;
  }

  getRetryAfterMs(): number {
    return this.context?.metadata?.retryAfterMs || 30000;
  }

  getSuggestions(): string[] {
    return [
      "Verifique se o endereço de e-mail está correto",
      "Tente novamente em alguns segundos",
      "Verifique se o e-mail não está na caixa de spam",
      "Entre em contato com o suporte se o problema persistir",
    ];
  }
}

export class PasswordResetEmailError extends DomainError {
  // ✅ Códigos, contexto e retry implementados
  constructor(email: string, cause?: string, context?: ErrorContext) {
    const message = cause
      ? `Erro ao enviar e-mail de recuperação de senha para ${email}: ${cause}`
      : `Erro ao enviar e-mail de recuperação de senha para ${email}`;

    const errorContext: ErrorContext = {
      entityType: "password_reset",
      entityId: email,
      operation: "send_reset_email",
      timestamp: new Date().toISOString(),
      metadata: {
        email,
        cause,
        canRetry: true,
        retryAfterMs: 60000, // 1 minuto
        ...context?.metadata,
      },
      ...context,
    };

    super(
      message,
      errorContext,
      ErrorCode.PASSWORD_RESET_EMAIL_FAILED,
      ErrorSeverity.MEDIUM
    );
    this.name = "PasswordResetEmailError";
  }

  canRetry(): boolean {
    return true;
  }

  getRetryAfterMs(): number {
    return this.context?.metadata?.retryAfterMs || 60000;
  }

  getSuggestions(): string[] {
    return [
      "Aguarde 1 minuto antes de tentar novamente",
      "Verifique se o e-mail existe em nossa plataforma",
      "Verifique a caixa de spam do seu e-mail",
      "Entre em contato com o suporte se necessário",
    ];
  }
}

export class EmailServiceError extends DomainError {
  // ✅ Contexto melhorado implementado
  constructor(
    operation: string,
    cause?: string,
    serviceProvider?: string,
    context?: ErrorContext
  ) {
    const message = cause
      ? `Falha na operação de email '${operation}': ${cause}`
      : `Falha na operação de email '${operation}'`;

    const errorContext: ErrorContext = {
      entityType: "email_service",
      operation,
      timestamp: new Date().toISOString(),
      metadata: {
        operation,
        cause,
        serviceProvider: serviceProvider || "unknown",
        canRetry: true,
        retryAfterMs: 5000, // 5 segundos
        ...context?.metadata,
      },
      ...context,
    };

    super(
      message,
      errorContext,
      ErrorCode.EMAIL_SERVICE_ERROR,
      ErrorSeverity.HIGH
    );
    this.name = "EmailServiceError";
  }

  getDebuggingInfo() {
    return {
      operation: this.context?.operation,
      cause: this.context?.metadata?.cause,
      serviceProvider: this.context?.metadata?.serviceProvider,
      timestamp: this.context?.timestamp,
      canRetry: this.context?.metadata?.canRetry,
    };
  }
}

export class SmtpConnectionError extends DomainError {
  // ✅ Contexto e retry implementados
  constructor(
    smtpHost?: string,
    smtpPort?: number,
    cause?: string,
    context?: ErrorContext
  ) {
    const message = `Falha na conexão com o servidor SMTP${smtpHost ? ` (${smtpHost}:${smtpPort})` : ""}${cause ? `: ${cause}` : ""}`;

    const errorContext: ErrorContext = {
      entityType: "smtp_connection",
      operation: "connect_smtp",
      timestamp: new Date().toISOString(),
      metadata: {
        smtpHost,
        smtpPort,
        cause,
        canRetry: true,
        retryAfterMs: 10000, // 10 segundos
        ...context?.metadata,
      },
      ...context,
    };

    super(
      message,
      errorContext,
      ErrorCode.SMTP_CONNECTION_ERROR,
      ErrorSeverity.CRITICAL
    );
    this.name = "SmtpConnectionError";
  }

  getConnectionInfo() {
    return {
      host: this.context?.metadata?.smtpHost,
      port: this.context?.metadata?.smtpPort,
      cause: this.context?.metadata?.cause,
    };
  }
}

export class EmailTemplateError extends DomainError {
  // ✅ Contexto específico implementado
  constructor(
    templateType: string,
    templateData?: Record<string, any>,
    cause?: string,
    context?: ErrorContext
  ) {
    const message = `Erro ao gerar template de email do tipo: ${templateType}${cause ? ` - ${cause}` : ""}`;

    const errorContext: ErrorContext = {
      entityType: "email_template",
      entityId: templateType,
      operation: "generate_template",
      timestamp: new Date().toISOString(),
      metadata: {
        templateType,
        templateData,
        cause,
        canRetry: false, // Template errors usually need code fixes
        ...context?.metadata,
      },
      ...context,
    };

    super(
      message,
      errorContext,
      ErrorCode.EMAIL_TEMPLATE_ERROR,
      ErrorSeverity.HIGH
    );
    this.name = "EmailTemplateError";
  }

  getTemplateInfo() {
    return {
      templateType: this.context?.entityId,
      templateData: this.context?.metadata?.templateData,
      cause: this.context?.metadata?.cause,
    };
  }

  getSuggestions(): string[] {
    return [
      "Verifique se o template existe no sistema",
      "Valide os dados fornecidos para o template",
      "Consulte a documentação dos templates",
      "Entre em contato com a equipe de desenvolvimento",
    ];
  }
}
