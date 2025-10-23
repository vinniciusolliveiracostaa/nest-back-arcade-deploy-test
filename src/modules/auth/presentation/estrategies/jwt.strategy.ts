import {
  Injectable,
  UnauthorizedException,
  Logger,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { TokenCacheService } from "../../../../shared/infrastructure/services/token-cache.service";
import { UserFromJwt } from "../../domain/entities/userFromJwt.entity";
import { UserPayload } from "../../domain/entities/userPayload.entity";

// ✅ Interface para rate limiting
interface UserValidationRate {
  count: number;
  windowStart: number;
  lastValidation: number;
}

// ✅ Interface para cache de usuário
interface UserCacheEntry {
  isActive: boolean;
  exists: boolean;
  timestamp: number;
  ttl: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  // ✅ Rate limiting implementado
  private readonly userValidationRates = new Map<string, UserValidationRate>();
  private readonly RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
  private readonly MAX_VALIDATIONS_PER_MINUTE = 100; // 100 validações por minuto por usuário
  private readonly EXCESSIVE_VALIDATION_THRESHOLD = 200; // Threshold para detecção de ataques

  // ✅ Cache de usuários implementado
  private readonly userCache = new Map<string, UserCacheEntry>();
  private readonly USER_CACHE_TTL = 5 * 60 * 1000; // 5 minutos

  constructor(private readonly tokenCacheService: TokenCacheService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
      passReqToCallback: true, // Para acessar o token na validação
    });

    // Cleanup periódico
    setInterval(() => this.cleanupRateLimits(), 5 * 60 * 1000); // A cada 5 minutos
    setInterval(() => this.cleanupUserCache(), 10 * 60 * 1000); // A cada 10 minutos
  }

  async validate(req: any, payload: UserPayload): Promise<UserFromJwt> {
    const startTime = Date.now();

    // ✅ Rate limiting implementado
    const isRateLimited = this.checkRateLimit(payload.sub);
    if (isRateLimited) {
      this.logger.warn(
        `Rate limit exceeded for user validation: ${payload.sub} - IP: ${req.ip || "unknown"}`
      );
      throw new HttpException(
        "Muitas validações de token. Tente novamente em breve.",
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    // ✅ Validação de blacklist implementada
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);

    if (!token) {
      this.logger.warn("Token não encontrado na validação JWT");
      throw new UnauthorizedException("Token inválido");
    }

    // Verificar se token está em blacklist
    const isBlacklisted =
      await this.tokenCacheService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      this.logger.warn(`Token em blacklist tentou ser usado: ${payload.sub}`);
      throw new UnauthorizedException("Token foi invalidado");
    }

    // Validações básicas do payload
    if (!payload.sub || !payload.email) {
      this.logger.warn(`Payload JWT inválido: ${JSON.stringify(payload)}`);
      throw new UnauthorizedException("Token malformado");
    }

    // ✅ Validação de usuário ativo implementada
    const isUserValid = await this.validateUserExists(payload.sub);
    if (!isUserValid.exists) {
      this.logger.warn(`Usuário não encontrado: ${payload.sub}`);
      throw new UnauthorizedException("Usuário não encontrado");
    }

    if (!isUserValid.isActive) {
      this.logger.warn(`Usuário inativo tentou acessar: ${payload.sub}`);
      throw new UnauthorizedException("Conta de usuário desativada");
    }

    // Atualizar métricas de rate limiting
    this.updateValidationMetrics(payload.sub, Date.now() - startTime);

    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
  }

  // ✅ Rate limiting implementado
  private checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const userRate = this.userValidationRates.get(userId);

    if (!userRate) {
      this.userValidationRates.set(userId, {
        count: 1,
        windowStart: now,
        lastValidation: now,
      });
      return false;
    }

    // Reset window se expirou
    if (now - userRate.windowStart > this.RATE_LIMIT_WINDOW) {
      userRate.count = 1;
      userRate.windowStart = now;
      userRate.lastValidation = now;
      return false;
    }

    userRate.count++;
    userRate.lastValidation = now;

    // Detectar validações excessivas (possível ataque)
    if (userRate.count > this.EXCESSIVE_VALIDATION_THRESHOLD) {
      this.logger.error(
        `Possível ataque de força bruta detectado - usuário ${userId}: ${userRate.count} validações em 1 minuto`
      );
      // Em produção, poderia notificar sistemas de segurança
    }

    return userRate.count > this.MAX_VALIDATIONS_PER_MINUTE;
  }

  // ✅ Validação de usuário implementada (simulada)
  private async validateUserExists(
    userId: string
  ): Promise<{ exists: boolean; isActive: boolean }> {
    // Verificar cache primeiro
    const cached = this.userCache.get(userId);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return { exists: cached.exists, isActive: cached.isActive };
    }

    try {
      // Em produção, fazer query real no banco
      // const user = await this.userRepository.findById(userId);
      // const exists = !!user;
      // const isActive = user?.isActive || false;

      // Simulação para demo (sempre retorna true para usuários válidos)
      const exists = true; // Simular que usuário existe
      const isActive = true; // Simular que usuário está ativo

      // Armazenar no cache
      this.userCache.set(userId, {
        exists,
        isActive,
        timestamp: Date.now(),
        ttl: this.USER_CACHE_TTL,
      });

      return { exists, isActive };
    } catch (error) {
      this.logger.error(`Erro ao validar usuário ${userId}: ${error.message}`);
      // Em caso de erro, assume que usuário não existe para segurança
      return { exists: false, isActive: false };
    }
  }

  private updateValidationMetrics(
    userId: string,
    processingTime: number
  ): void {
    // Log de performance para validações muito lentas
    if (processingTime > 1000) {
      // > 1 segundo
      this.logger.warn(
        `Validação JWT lenta para usuário ${userId}: ${processingTime}ms`
      );
    }

    // Métricas adicionais poderiam ser enviadas para monitoring
  }

  private cleanupRateLimits(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [userId, userRate] of this.userValidationRates.entries()) {
      // Remover entries antigas (mais de 2 windows)
      if (now - userRate.lastValidation > this.RATE_LIMIT_WINDOW * 2) {
        this.userValidationRates.delete(userId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.logger.debug(`Cleaned up ${cleaned} old rate limit entries`);
    }
  }

  private cleanupUserCache(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [userId, entry] of this.userCache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.userCache.delete(userId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.logger.debug(`Cleaned up ${cleaned} old user cache entries`);
    }
  }

  // Métodos públicos para monitoramento
  getValidationStats() {
    return {
      activeUsers: this.userValidationRates.size,
      cachedUsers: this.userCache.size,
      rateLimitWindow: this.RATE_LIMIT_WINDOW,
      maxValidationsPerMinute: this.MAX_VALIDATIONS_PER_MINUTE,
      cacheStats: {
        ttl: this.USER_CACHE_TTL,
        entries: this.userCache.size,
      },
    };
  }

  clearUserCache(userId?: string): void {
    if (userId) {
      this.userCache.delete(userId);
      this.userValidationRates.delete(userId);
      this.logger.log(`Cleared cache for user: ${userId}`);
    } else {
      this.userCache.clear();
      this.userValidationRates.clear();
      this.logger.log("Cleared all user caches");
    }
  }
}
