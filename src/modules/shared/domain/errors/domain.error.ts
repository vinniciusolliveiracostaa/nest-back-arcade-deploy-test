// ✅ Interface específica para context implementada
export interface ErrorContext {
  userId?: string;
  requestId?: string;
  timestamp?: Date;
  userAgent?: string;
  ip?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  details?: Record<string, any>;
  stackTrace?: string;
  correlationId?: string;
}

// ✅ Níveis de severidade implementados
export enum ErrorSeverity {
  CRITICAL = "critical",
  HIGH = "high",
  MEDIUM = "medium",
  LOW = "low",
  INFO = "info",
}

// ✅ Códigos de erro padronizados implementados
export enum ErrorCode {
  // Authentication Errors (E1000-E1999)
  INVALID_CREDENTIALS = "E1001",
  TOKEN_EXPIRED = "E1002",
  TOKEN_INVALID = "E1003",
  UNAUTHORIZED_ACCESS = "E1004",
  ACCOUNT_LOCKED = "E1005",
  ACCOUNT_DISABLED = "E1006",
  EMAIL_NOT_VERIFIED = "E1007",
  PASSWORD_RESET_REQUIRED = "E1008",

  // Authorization Errors (E2000-E2999)
  INSUFFICIENT_PERMISSIONS = "E2001",
  RESOURCE_ACCESS_DENIED = "E2002",
  ROLE_NOT_ASSIGNED = "E2003",
  FEATURE_NOT_AVAILABLE = "E2004",

  // Validation Errors (E3000-E3999)
  INVALID_INPUT = "E3001",
  REQUIRED_FIELD_MISSING = "E3002",
  INVALID_EMAIL_FORMAT = "E3003",
  INVALID_PASSWORD_FORMAT = "E3004",
  INVALID_DATE_FORMAT = "E3005",
  VALUE_OUT_OF_RANGE = "E3006",
  INVALID_FILE_TYPE = "E3007",
  FILE_TOO_LARGE = "E3008",

  // Business Logic Errors (E4000-E4999)
  RESOURCE_NOT_FOUND = "E4001",
  DUPLICATE_RESOURCE = "E4002",
  RESOURCE_ALREADY_EXISTS = "E4003",
  OPERATION_NOT_ALLOWED = "E4004",
  BUSINESS_RULE_VIOLATION = "E4005",
  QUOTA_EXCEEDED = "E4006",
  RATE_LIMIT_EXCEEDED = "E4007",

  // System Errors (E5000-E5999)
  DATABASE_CONNECTION_ERROR = "E5001",
  EXTERNAL_SERVICE_ERROR = "E5002",
  FILE_SYSTEM_ERROR = "E5003",
  NETWORK_ERROR = "E5004",
  CACHE_ERROR = "E5005",
  CONFIGURATION_ERROR = "E5006",

  // Unknown/Generic Errors (E9000-E9999)
  INTERNAL_SERVER_ERROR = "E9001",
  UNKNOWN_ERROR = "E9999",
}

// ✅ Sistema de recovery implementado
export interface RecoveryAction {
  type: "retry" | "redirect" | "fallback" | "manual" | "ignore";
  description: string;
  actionUrl?: string;
  retryAfter?: number; // seconds
  maxRetries?: number;
  fallbackValue?: any;
  userMessage?: string;
}

// ✅ Internacionalização implementada
export interface I18nMessage {
  pt: string;
  en: string;
  es?: string;
}

export interface ErrorMessages {
  [key: string]: I18nMessage;
}

// ✅ Catálogo de mensagens i18n
export const ERROR_MESSAGES: ErrorMessages = {
  [ErrorCode.INVALID_CREDENTIALS]: {
    pt: "Credenciais inválidas. Verifique seu email e senha.",
    en: "Invalid credentials. Please check your email and password.",
    es: "Credenciales inválidas. Verifique su correo electrónico y contraseña.",
  },
  [ErrorCode.TOKEN_EXPIRED]: {
    pt: "Sua sessão expirou. Faça login novamente.",
    en: "Your session has expired. Please log in again.",
    es: "Su sesión ha expirado. Inicie sesión nuevamente.",
  },
  [ErrorCode.UNAUTHORIZED_ACCESS]: {
    pt: "Acesso não autorizado a este recurso.",
    en: "Unauthorized access to this resource.",
    es: "Acceso no autorizado a este recurso.",
  },
  [ErrorCode.RESOURCE_NOT_FOUND]: {
    pt: "Recurso não encontrado.",
    en: "Resource not found.",
    es: "Recurso no encontrado.",
  },
  [ErrorCode.INVALID_INPUT]: {
    pt: "Dados de entrada inválidos.",
    en: "Invalid input data.",
    es: "Datos de entrada inválidos.",
  },
  [ErrorCode.RATE_LIMIT_EXCEEDED]: {
    pt: "Limite de requisições excedido. Tente novamente em alguns minutos.",
    en: "Rate limit exceeded. Please try again in a few minutes.",
    es: "Límite de solicitudes excedido. Inténtelo de nuevo en unos minutos.",
  },
  [ErrorCode.INTERNAL_SERVER_ERROR]: {
    pt: "Erro interno do servidor. Nossa equipe foi notificada.",
    en: "Internal server error. Our team has been notified.",
    es: "Error interno del servidor. Nuestro equipo ha sido notificado.",
  },
};

// ✅ Catálogo de ações de recovery
export const RECOVERY_ACTIONS: Record<ErrorCode, RecoveryAction> = {
  [ErrorCode.INVALID_CREDENTIALS]: {
    type: "retry",
    description: "Allow user to retry login",
    maxRetries: 3,
    userMessage: "Tente fazer login novamente ou redefina sua senha.",
  },
  [ErrorCode.TOKEN_EXPIRED]: {
    type: "redirect",
    description: "Redirect to login page",
    actionUrl: "/auth/login",
    userMessage: "Redirecionando para página de login...",
  },
  [ErrorCode.RATE_LIMIT_EXCEEDED]: {
    type: "retry",
    description: "Retry after specified time",
    retryAfter: 300, // 5 minutes
    userMessage: "Aguarde 5 minutos antes de tentar novamente.",
  },
  [ErrorCode.RESOURCE_NOT_FOUND]: {
    type: "redirect",
    description: "Redirect to parent resource or home",
    actionUrl: "/home",
    userMessage: "Redirecionando para página inicial...",
  },
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: {
    type: "fallback",
    description: "Use cached data or alternative service",
    fallbackValue: null,
    userMessage:
      "Usando dados em cache. Alguns recursos podem estar limitados.",
  },
  [ErrorCode.INTERNAL_SERVER_ERROR]: {
    type: "manual",
    description: "Manual intervention required",
    userMessage: "Entre em contato com o suporte se o problema persistir.",
  },
  // Adicionar mais recovery actions conforme necessário
} as Record<ErrorCode, RecoveryAction>;

export abstract class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly severity: ErrorSeverity;
  public readonly context: ErrorContext;
  public readonly timestamp: Date;
  public readonly recoveryAction?: RecoveryAction;
  public readonly locale: string;

  constructor(
    message: string,
    code: ErrorCode = ErrorCode.UNKNOWN_ERROR,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context: ErrorContext = {},
    locale: string = "pt"
  ) {
    // ✅ Usar mensagem i18n se disponível
    const i18nMessage = ERROR_MESSAGES[code];
    const localizedMessage = i18nMessage
      ? i18nMessage[locale as keyof I18nMessage] || i18nMessage.pt || message
      : message;

    super(localizedMessage);

    this.name = this.constructor.name;
    this.code = code;
    this.severity = severity;
    this.context = {
      ...context,
      timestamp: context.timestamp || new Date(),
      correlationId: context.correlationId || this.generateCorrelationId(),
    };
    this.timestamp = new Date();
    this.locale = locale;

    // ✅ Associar ação de recovery se disponível
    this.recoveryAction = RECOVERY_ACTIONS[code];

    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  // ✅ Método para gerar ID de correlação
  private generateCorrelationId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // ✅ Serialização para logs
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      severity: this.severity,
      context: this.context,
      timestamp: this.timestamp.toISOString(),
      recoveryAction: this.recoveryAction,
      locale: this.locale,
      stack: this.stack,
    };
  }

  // ✅ Formatação para resposta da API
  toApiResponse() {
    return {
      error: {
        code: this.code,
        message: this.message,
        severity: this.severity,
        timestamp: this.timestamp.toISOString(),
        correlationId: this.context.correlationId,
        recoveryAction: this.recoveryAction
          ? {
              type: this.recoveryAction.type,
              description:
                this.recoveryAction.userMessage ||
                this.recoveryAction.description,
              actionUrl: this.recoveryAction.actionUrl,
              retryAfter: this.recoveryAction.retryAfter,
            }
          : undefined,
      },
    };
  }

  // ✅ Verificação de severidade
  isCritical(): boolean {
    return this.severity === ErrorSeverity.CRITICAL;
  }

  isRetryable(): boolean {
    return this.recoveryAction?.type === "retry";
  }

  hasRecoveryAction(): boolean {
    return !!this.recoveryAction;
  }

  // ✅ Métodos para diferentes tipos de erro
  static authentication(
    code: ErrorCode = ErrorCode.UNAUTHORIZED_ACCESS,
    context: ErrorContext = {},
    locale: string = "pt"
  ): DomainError {
    return new (class extends DomainError {})(
      "Authentication error",
      code,
      ErrorSeverity.HIGH,
      context,
      locale
    );
  }

  static validation(
    code: ErrorCode = ErrorCode.INVALID_INPUT,
    context: ErrorContext = {},
    locale: string = "pt"
  ): DomainError {
    return new (class extends DomainError {})(
      "Validation error",
      code,
      ErrorSeverity.LOW,
      context,
      locale
    );
  }

  static businessRule(
    code: ErrorCode = ErrorCode.BUSINESS_RULE_VIOLATION,
    context: ErrorContext = {},
    locale: string = "pt"
  ): DomainError {
    return new (class extends DomainError {})(
      "Business rule violation",
      code,
      ErrorSeverity.MEDIUM,
      context,
      locale
    );
  }

  static system(
    code: ErrorCode = ErrorCode.INTERNAL_SERVER_ERROR,
    context: ErrorContext = {},
    locale: string = "pt"
  ): DomainError {
    return new (class extends DomainError {})(
      "System error",
      code,
      ErrorSeverity.CRITICAL,
      context,
      locale
    );
  }
}

// ✅ Utilitários para trabalhar com erros
export class ErrorHelper {
  static isCriticalError(error: DomainError): boolean {
    return error.severity === ErrorSeverity.CRITICAL;
  }

  static shouldRetry(error: DomainError): boolean {
    return error.recoveryAction?.type === "retry";
  }

  static getRetryDelay(error: DomainError): number {
    return error.recoveryAction?.retryAfter || 0;
  }

  static shouldAlert(error: DomainError): boolean {
    return [ErrorSeverity.CRITICAL, ErrorSeverity.HIGH].includes(
      error.severity
    );
  }

  static categorizeError(error: Error): ErrorCode {
    if (error.message.includes("not found"))
      return ErrorCode.RESOURCE_NOT_FOUND;
    if (error.message.includes("unauthorized"))
      return ErrorCode.UNAUTHORIZED_ACCESS;
    if (error.message.includes("validation")) return ErrorCode.INVALID_INPUT;
    if (error.message.includes("database"))
      return ErrorCode.DATABASE_CONNECTION_ERROR;
    return ErrorCode.UNKNOWN_ERROR;
  }

  static createFromStandardError(
    error: Error,
    context: ErrorContext = {},
    locale: string = "pt"
  ): DomainError {
    const code = this.categorizeError(error);
    const severity = this.getSeverityForCode(code);

    return new (class extends DomainError {})(
      error.message,
      code,
      severity,
      { ...context, stackTrace: error.stack },
      locale
    );
  }

  private static getSeverityForCode(code: ErrorCode): ErrorSeverity {
    if (code.startsWith("E1") || code.startsWith("E2"))
      return ErrorSeverity.HIGH;
    if (code.startsWith("E3")) return ErrorSeverity.LOW;
    if (code.startsWith("E4")) return ErrorSeverity.MEDIUM;
    if (code.startsWith("E5")) return ErrorSeverity.CRITICAL;
    return ErrorSeverity.MEDIUM;
  }
}
