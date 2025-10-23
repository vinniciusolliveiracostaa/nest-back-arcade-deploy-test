// ✅ Interface específica implementada para context
export interface ErrorContext {
  entityId?: string;
  entityType?: string;
  userId?: string;
  operation?: string;
  timestamp?: string;
  metadata?: Record<string, any>;
  stackTrace?: string;
}

// ✅ Sistema de códigos de erro padronizados
export enum ErrorCode {
  // Domain Errors (1000-1999)
  VALIDATION_ERROR = "E1001",
  NOT_FOUND = "E1002",
  UNAUTHORIZED = "E1003",
  FORBIDDEN = "E1004",
  CONFLICT = "E1005",

  // Business Logic Errors (2000-2999)
  INSUFFICIENT_TOKENS = "E2001",
  ITEM_NOT_FOUND = "E2002",
  USER_ALREADY_EXISTS = "E2003",
  INVALID_CREDENTIALS = "E2004",
  EMAIL_VERIFICATION_FAILED = "E2005",
  PASSWORD_RESET_EMAIL_FAILED = "E2006",

  // System Errors (3000-3999)
  DATABASE_ERROR = "E3001",
  EXTERNAL_SERVICE_ERROR = "E3002",
  RATE_LIMIT_EXCEEDED = "E3003",
  EMAIL_SERVICE_ERROR = "E3004",
  SMTP_CONNECTION_ERROR = "E3005",
  EMAIL_TEMPLATE_ERROR = "E3006",

  // Unknown Error
  UNKNOWN = "E9999",
}

// ✅ Níveis de severidade implementados
export enum ErrorSeverity {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

// ✅ Interface para sugestões de recuperação
export interface ErrorRecovery {
  canRetry: boolean;
  retryAfterMs?: number;
  suggestions: string[];
  contactSupport?: boolean;
}

// ✅ Mensagens i18n básica implementada
export const ErrorMessages = {
  pt: {
    [ErrorCode.VALIDATION_ERROR]: "Dados de entrada inválidos",
    [ErrorCode.NOT_FOUND]: "Recurso não encontrado",
    [ErrorCode.UNAUTHORIZED]: "Acesso não autorizado",
    [ErrorCode.FORBIDDEN]: "Acesso negado",
    [ErrorCode.CONFLICT]: "Conflito de dados",
    [ErrorCode.INSUFFICIENT_TOKENS]: "Tokens insuficientes",
    [ErrorCode.ITEM_NOT_FOUND]: "Item não encontrado",
    [ErrorCode.USER_ALREADY_EXISTS]: "Usuário já existe",
    [ErrorCode.INVALID_CREDENTIALS]: "Credenciais inválidas",
    [ErrorCode.DATABASE_ERROR]: "Erro interno do sistema",
    [ErrorCode.EXTERNAL_SERVICE_ERROR]: "Serviço temporariamente indisponível",
    [ErrorCode.RATE_LIMIT_EXCEEDED]:
      "Muitas tentativas, tente novamente em breve",
    [ErrorCode.UNKNOWN]: "Erro desconhecido",
  },
  en: {
    [ErrorCode.VALIDATION_ERROR]: "Invalid input data",
    [ErrorCode.NOT_FOUND]: "Resource not found",
    [ErrorCode.UNAUTHORIZED]: "Unauthorized access",
    [ErrorCode.FORBIDDEN]: "Access denied",
    [ErrorCode.CONFLICT]: "Data conflict",
    [ErrorCode.INSUFFICIENT_TOKENS]: "Insufficient tokens",
    [ErrorCode.ITEM_NOT_FOUND]: "Item not found",
    [ErrorCode.USER_ALREADY_EXISTS]: "User already exists",
    [ErrorCode.INVALID_CREDENTIALS]: "Invalid credentials",
    [ErrorCode.DATABASE_ERROR]: "Internal system error",
    [ErrorCode.EXTERNAL_SERVICE_ERROR]: "Service temporarily unavailable",
    [ErrorCode.RATE_LIMIT_EXCEEDED]: "Too many attempts, try again later",
    [ErrorCode.UNKNOWN]: "Unknown error",
  },
};

export abstract class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly severity: ErrorSeverity;
  public readonly recovery: ErrorRecovery;
  public readonly timestamp: string;

  constructor(
    message: string,
    public readonly context?: ErrorContext,
    code: ErrorCode = ErrorCode.UNKNOWN,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.severity = severity;
    this.timestamp = new Date().toISOString();

    // ✅ Sugestões de recuperação automática implementadas
    this.recovery = this.generateRecovery();

    // Adicionar timestamp ao context se não existir
    if (this.context && !this.context.timestamp) {
      this.context.timestamp = this.timestamp;
    }
  }

  // ✅ Sistema de recuperação automática
  private generateRecovery(): ErrorRecovery {
    switch (this.code) {
      case ErrorCode.RATE_LIMIT_EXCEEDED:
        return {
          canRetry: true,
          retryAfterMs: 60000, // 1 minuto
          suggestions: [
            "Aguarde um minuto antes de tentar novamente",
            "Reduza a frequência de requisições",
          ],
        };

      case ErrorCode.EXTERNAL_SERVICE_ERROR:
        return {
          canRetry: true,
          retryAfterMs: 5000, // 5 segundos
          suggestions: [
            "Tente novamente em alguns segundos",
            "Verifique sua conexão com a internet",
          ],
        };

      case ErrorCode.UNAUTHORIZED:
        return {
          canRetry: false,
          suggestions: ["Faça login novamente", "Verifique suas credenciais"],
        };

      case ErrorCode.INSUFFICIENT_TOKENS:
        return {
          canRetry: false,
          suggestions: [
            "Compre mais tokens",
            "Participe de atividades para ganhar tokens",
            "Verifique promoções disponíveis",
          ],
        };

      case ErrorCode.VALIDATION_ERROR:
        return {
          canRetry: false,
          suggestions: [
            "Verifique os dados inseridos",
            "Consulte a documentação da API",
          ],
        };

      default:
        return {
          canRetry: false,
          suggestions: ["Tente novamente mais tarde"],
          contactSupport: this.severity === ErrorSeverity.CRITICAL,
        };
    }
  }

  // ✅ Método para obter mensagem internacionalizada
  getLocalizedMessage(language: "pt" | "en" = "pt"): string {
    return ErrorMessages[language][this.code] || this.message;
  }

  // Método para verificar se erro é crítico
  isCritical(): boolean {
    return this.severity === ErrorSeverity.CRITICAL;
  }

  // Método para verificar se pode tentar novamente
  canRetry(): boolean {
    return this.recovery.canRetry;
  }

  // Método para obter contexto completo do erro
  getFullContext() {
    return {
      error: {
        name: this.name,
        message: this.message,
        code: this.code,
        severity: this.severity,
        timestamp: this.timestamp,
      },
      context: this.context,
      recovery: this.recovery,
    };
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, context?: ErrorContext) {
    super(message, context, ErrorCode.VALIDATION_ERROR, ErrorSeverity.LOW);
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string, context?: ErrorContext) {
    super(message, context, ErrorCode.NOT_FOUND, ErrorSeverity.MEDIUM);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message: string, context?: ErrorContext) {
    super(message, context, ErrorCode.UNAUTHORIZED, ErrorSeverity.HIGH);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message: string, context?: ErrorContext) {
    super(message, context, ErrorCode.FORBIDDEN, ErrorSeverity.HIGH);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, context?: ErrorContext) {
    super(message, context, ErrorCode.CONFLICT, ErrorSeverity.MEDIUM);
  }
}
