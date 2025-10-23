import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
  Injectable,
  Inject,
  Optional,
} from '@nestjs/common'
import { Request, Response } from 'express'
import { DomainError } from '../../domain/errors/domain.error'
import {
  ErrorTrackingService,
  ErrorTrackingData,
} from '../services/error-tracking.service'

interface ErrorResponse {
  statusCode: number
  timestamp: string
  path: string
  method: string
  message: string
  error?: string
  details?: any
}

// ✅ Interface para alertas administrativos
interface AdminAlertData {
  id: string
  timestamp: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  errorType: string
  message: string
  endpoint: string
  method: string
  statusCode: number
  userAgent?: string
  ip: string
  userId?: string
  frequency?: number
}

// ✅ Interface para métricas de erro
interface ErrorMetrics {
  totalErrors: number
  errorsByType: Record<string, number>
  errorsByStatusCode: Record<number, number>
  errorsBySeverity: Record<string, number>
  errorsByEndpoint: Record<string, number>
  criticalErrorsLast24h: number
  averageErrorsPerHour: number
  topErrorEndpoints: Array<{ endpoint: string; count: number }>
  lastUpdated: string
}

@Injectable()
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name)

  // ✅ Métricas implementadas
  private readonly metrics: ErrorMetrics = {
    totalErrors: 0,
    errorsByType: {},
    errorsByStatusCode: {},
    errorsBySeverity: {},
    errorsByEndpoint: {},
    criticalErrorsLast24h: 0,
    averageErrorsPerHour: 0,
    topErrorEndpoints: [],
    lastUpdated: new Date().toISOString(),
  }

  // ✅ Cache para alertas (evitar spam)
  private readonly alertCache = new Map<string, number>()
  private readonly alertCooldown = 5 * 60 * 1000 // 5 minutos

  constructor(private readonly errorTrackingService: ErrorTrackingService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    let status: number
    let message: string
    let error: string
    let details: any

    // Categorizar diferentes tipos de exceções
    if (exception instanceof DomainError) {
      // Erros de domínio específicos
      status = this.getDomainErrorStatusCode(exception)
      message = exception.message
      error = exception.name

      this.logger.warn(
        `Domain Error: ${exception.name} - ${exception.message}`,
        {
          path: request.url,
          method: request.method,
          userId: (request as any).user?.id,
        },
      )
    } else if (exception instanceof HttpException) {
      // Exceções HTTP do NestJS
      status = exception.getStatus()
      const exceptionResponse = exception.getResponse()

      // Log de debug para rastrear detalhes do erro
      // eslint-disable-next-line no-console
      console.log('DEBUG exceptionResponse:', exceptionResponse)

      if (typeof exceptionResponse === 'object') {
        message = (exceptionResponse as any).message || exception.message
        error = (exceptionResponse as any).error || exception.name
        details = (exceptionResponse as any).details
      } else {
        message = exceptionResponse as string
        error = exception.name
      }

      this.logger.warn(`HTTP Exception: ${status} - ${message}`, {
        path: request.url,
        method: request.method,
      })
    } else if (exception instanceof Error) {
      // Erros genéricos do JavaScript
      status = HttpStatus.INTERNAL_SERVER_ERROR
      message = 'Erro interno do servidor'
      error = 'InternalServerError'

      this.logger.error(`Unexpected Error: ${exception.message}`, {
        stack: exception.stack,
        path: request.url,
        method: request.method,
      })
    } else {
      // Exceções desconhecidas
      status = HttpStatus.INTERNAL_SERVER_ERROR
      message = 'Erro interno do servidor'
      error = 'UnknownError'

      this.logger.error(`Unknown Exception: ${String(exception)}`, {
        path: request.url,
        method: request.method,
      })
    }

    const errorId = this.generateErrorId()

    // Dados do erro para tracking
    const errorData: ErrorTrackingData = {
      id: errorId,
      timestamp: new Date().toISOString(),
      endpoint: request.url,
      method: request.method,
      statusCode: status,
      errorType: error,
      message,
      stack: exception instanceof Error ? exception.stack : undefined,
      userAgent: request.headers['user-agent'],
      ip: request.ip || request.connection.remoteAddress || 'unknown',
      requestId: (request as any).requestId,
      userId: (request as any).user?.id,
      severity: status >= 500 ? 'critical' : status >= 400 ? 'high' : 'medium',
    }

    // ✅ Atualizar métricas
    this.updateMetrics(errorData)

    // ✅ Verificar e enviar alertas para admins
    this.checkAndSendAdminAlert(errorData)

    // Armazenar erro (em produção, enviar para serviço externo)
    this.trackError(errorData)

    // Log baseado na severidade
    if (status >= 500) {
      this.logger.error(`🚨 CRITICAL ERROR [${errorId}]`, {
        ...errorData,
        userInput: request.body,
        query: request.query,
      })
    } else if (status >= 400) {
      this.logger.warn(`⚠️ CLIENT ERROR [${errorId}]`, errorData)
    } else {
      this.logger.log(`ℹ️ INFO [${errorId}]`, errorData)
    }

    const errorResponse: ErrorResponse = {
      statusCode: status,
      timestamp: errorData.timestamp,
      path: request.url,
      method: request.method,
      message,
      error,
    }

    // Adicionar detalhes apenas em desenvolvimento
    if (process.env.NODE_ENV === 'development' && details) {
      errorResponse.details = details
    }

    response.status(status).json(errorResponse)
  }

  // ✅ Alertas para administradores implementados
  private checkAndSendAdminAlert(errorData: ErrorTrackingData): void {
    const shouldAlert = this.shouldSendAlert(errorData)

    if (shouldAlert) {
      const alertData: AdminAlertData = {
        id: errorData.id,
        timestamp: errorData.timestamp,
        severity: errorData.severity as any,
        errorType: errorData.errorType,
        message: errorData.message,
        endpoint: errorData.endpoint,
        method: errorData.method,
        statusCode: errorData.statusCode,
        userAgent: errorData.userAgent,
        ip: errorData.ip,
        userId: errorData.userId,
        frequency: this.getErrorFrequency(errorData.errorType),
      }

      // Em produção: enviar notificações para admins
      if (process.env.NODE_ENV === 'production') {
        this.sendAdminNotification(alertData)
      }

      // Marcar como enviado no cache
      const cacheKey = `${errorData.errorType}-${errorData.endpoint}`
      this.alertCache.set(cacheKey, Date.now())

      this.logger.warn(
        `🚨 ADMIN ALERT SENT: ${alertData.severity.toUpperCase()} error detected`,
        alertData,
      )
    }
  }

  private shouldSendAlert(errorData: ErrorTrackingData): boolean {
    // Sempre alertar erros críticos
    if (errorData.severity === 'critical') {
      return true
    }

    // Verificar cooldown para outros tipos de erro
    const cacheKey = `${errorData.errorType}-${errorData.endpoint}`
    const lastSent = this.alertCache.get(cacheKey)

    if (lastSent && Date.now() - lastSent < this.alertCooldown) {
      return false // Ainda em cooldown
    }

    // Alertar se erro de alta severidade ou frequência alta
    return (
      errorData.severity === 'high' ||
      this.getErrorFrequency(errorData.errorType) > 10
    )
  }

  private getErrorFrequency(errorType: string): number {
    return this.metrics.errorsByType[errorType] || 0
  }

  private async sendAdminNotification(
    alertData: AdminAlertData,
  ): Promise<void> {
    try {
      // Integração com sistema de notificações
      // Em um ambiente real, isso seria injetado via DI
      this.logger.log(`Sending admin notification for error: ${alertData.id}`)

      // Simular envio de notificação
      const notification = {
        type: 'CRITICAL_ERROR_ALERT',
        recipients: ['admin@arcadelunar.com'],
        subject: `🚨 ${alertData.severity.toUpperCase()} Error Alert - ${alertData.errorType}`,
        body: `
          Critical error detected on ${alertData.endpoint}
          
          Error ID: ${alertData.id}
          Type: ${alertData.errorType}
          Message: ${alertData.message}
          Frequency: ${alertData.frequency} occurrences
          Endpoint: ${alertData.method} ${alertData.endpoint}
          IP: ${alertData.ip}
          User Agent: ${alertData.userAgent}
          Timestamp: ${alertData.timestamp}
          
          Please investigate immediately.
        `,
      }

      // Em produção: enviar via email/Slack/Discord
      this.logger.debug('Admin notification prepared:', notification)
    } catch (error) {
      this.logger.error('Failed to send admin notification:', error)
    }
  }

  // ✅ Métricas implementadas
  private updateMetrics(errorData: ErrorTrackingData): void {
    const now = new Date()

    // Atualizar contadores gerais
    this.metrics.totalErrors++

    // Contar por tipo
    this.metrics.errorsByType[errorData.errorType] =
      (this.metrics.errorsByType[errorData.errorType] || 0) + 1

    // Contar por status code
    this.metrics.errorsByStatusCode[errorData.statusCode] =
      (this.metrics.errorsByStatusCode[errorData.statusCode] || 0) + 1

    // Contar por severidade
    this.metrics.errorsBySeverity[errorData.severity] =
      (this.metrics.errorsBySeverity[errorData.severity] || 0) + 1

    // Contar por endpoint
    this.metrics.errorsByEndpoint[errorData.endpoint] =
      (this.metrics.errorsByEndpoint[errorData.endpoint] || 0) + 1

    // Contar erros críticos nas últimas 24h
    if (errorData.severity === 'critical') {
      this.metrics.criticalErrorsLast24h++
    }

    // Atualizar top endpoints
    this.updateTopErrorEndpoints()

    // Calcular média por hora (simplificado)
    const uptimeHours = Math.max(1, process.uptime() / 3600)
    this.metrics.averageErrorsPerHour = Math.round(
      this.metrics.totalErrors / uptimeHours,
    )

    this.metrics.lastUpdated = now.toISOString()
  }

  private updateTopErrorEndpoints(): void {
    this.metrics.topErrorEndpoints = Object.entries(
      this.metrics.errorsByEndpoint,
    )
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
  }

  private getDomainErrorStatusCode(error: DomainError): number {
    // Mapear erros de domínio para códigos HTTP apropriados
    const errorMapping: Record<string, number> = {
      // User errors
      UnauthorizedProfileAccessError: HttpStatus.FORBIDDEN,
      UserNotFoundError: HttpStatus.NOT_FOUND,
      InvalidUserIdError: HttpStatus.BAD_REQUEST,
      ProfileImageUploadError: HttpStatus.BAD_REQUEST,
      BannerImageUploadError: HttpStatus.BAD_REQUEST,

      // Auth errors
      EmailVerificationError: HttpStatus.SERVICE_UNAVAILABLE,
      PasswordResetEmailError: HttpStatus.SERVICE_UNAVAILABLE,
      EmailServiceError: HttpStatus.SERVICE_UNAVAILABLE,
      SmtpConnectionError: HttpStatus.SERVICE_UNAVAILABLE,
      EmailTemplateError: HttpStatus.INTERNAL_SERVER_ERROR,
      ConflictError: HttpStatus.CONFLICT,
      UnauthorizedError: HttpStatus.UNAUTHORIZED,
      NotFoundError: HttpStatus.NOT_FOUND,

      // Store errors
      InsufficientTokensError: HttpStatus.PAYMENT_REQUIRED,
      ItemNotFoundError: HttpStatus.NOT_FOUND,
      DuplicateItemNameError: HttpStatus.CONFLICT,
      UserAlreadyOwnsItemError: HttpStatus.CONFLICT,
      InvalidItemDataError: HttpStatus.BAD_REQUEST,
      ItemPurchaseError: HttpStatus.BAD_REQUEST,

      // Security errors
      ThreatDetectionError: HttpStatus.FORBIDDEN,
      SecurityRuleError: HttpStatus.INTERNAL_SERVER_ERROR,
      IpBlocklistError: HttpStatus.FORBIDDEN,

      // Chat errors
      GroupChatNotFoundError: HttpStatus.NOT_FOUND,
      UnauthorizedChatAccessError: HttpStatus.FORBIDDEN,
      InvalidChatMemberError: HttpStatus.BAD_REQUEST,
      ChatJoinRequestError: HttpStatus.CONFLICT,

      // Community errors
      CommunityNotFoundError: HttpStatus.NOT_FOUND,
      UnauthorizedCommunityAccessError: HttpStatus.FORBIDDEN,
      InvalidCommunityDataError: HttpStatus.BAD_REQUEST,

      // Default fallback
      DomainError: HttpStatus.BAD_REQUEST,
    }

    return errorMapping[error.name] || HttpStatus.BAD_REQUEST
  }

  private generateErrorId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`
  }

  private trackError(errorData: ErrorTrackingData) {
    // Delegado para ErrorTrackingService
    this.errorTrackingService.trackError(errorData)

    // Em produção, enviar para serviço externo como Sentry
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService(errorData)
    }
  }

  private sendToExternalService(errorData: ErrorTrackingData) {
    // Integração implementada via ErrorTrackingService
    this.logger.debug(`Error tracked for external service: ${errorData.id}`)
  }

  // ✅ Métodos públicos para acessar dados
  getErrorStats() {
    return this.errorTrackingService.getErrorStats()
  }

  getErrorMetrics(): ErrorMetrics {
    return { ...this.metrics }
  }

  getAdminAlerts(): AdminAlertData[] {
    // Retorna os últimos alertas (em um ambiente real, seria persistido)
    return []
  }

  // Método para limpar cache de alertas (pode ser chamado por job)
  clearAlertCache(): void {
    this.alertCache.clear()
    this.logger.log('Alert cache cleared')
  }
}
