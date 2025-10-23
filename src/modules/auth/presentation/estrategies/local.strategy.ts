import {
  Injectable,
  BadRequestException,
  Logger,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-local";
import { AuthService } from "../../application/services/auth.service";

// ✅ Interfaces implementadas
interface LoginAttempt {
  count: number;
  windowStart: number;
  lastAttempt: number;
  blocked: boolean;
  consecutiveFailures: number;
}

interface SuspiciousActivity {
  failedAttempts: number;
  lastFailedAttempt: number;
  differentIPs: Set<string>;
  blocked: boolean;
  blockUntil?: number;
}

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(LocalStrategy.name);

  // ✅ Rate limiting implementado
  private readonly ipAttempts = new Map<string, LoginAttempt>();
  private readonly emailAttempts = new Map<string, SuspiciousActivity>();

  // Configurações de rate limiting
  private readonly RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutos
  private readonly MAX_ATTEMPTS_PER_IP = 15; // 10 tentativas por IP
  private readonly MAX_ATTEMPTS_PER_EMAIL = 5; // 5 tentativas por email
  private readonly BLOCK_DURATION = 30 * 60 * 1000; // 30 minutos de bloqueio
  private readonly SUSPICIOUS_IP_THRESHOLD = 3; // IPs diferentes para mesmo email

  // ✅ Validações avançadas implementadas
  private readonly BLOCKED_EMAIL_PATTERNS = [
    /temp.*mail/i,
    /throwaway/i,
    /guerrilla.*mail/i,
    /10minutemail/i,
    /mailinator/i,
  ];

  private readonly SUSPICIOUS_DOMAINS = new Set([
    "tempmail.com",
    "guerrillamail.com",
    "mailinator.com",
    "10minutemail.com",
    "tempmail.org",
  ]);

  constructor(private authService: AuthService) {
    super({
      usernameField: "email",
      passReqToCallback: true, // Para acessar req (IP, headers)
    });

    // Cleanup periódico
    setInterval(() => this.cleanupAttempts(), 10 * 60 * 1000); // A cada 10 minutos
  }

  async validate(req: any, email: string, password: string) {
    const startTime = Date.now();
    const clientIP = this.getClientIP(req);
    const userAgent = req.get("User-Agent") || "unknown";

    // ✅ Validações básicas implementadas
    if (!email || !password) {
      this.logger.warn(
        `Login attempt with missing credentials - IP: ${clientIP}`
      );
      throw new BadRequestException("Email e senha são obrigatórios");
    }

    // ✅ Validação de formato de email implementada
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      this.logger.warn(
        `Tentativa de login com email inválido: ${email} - IP: ${clientIP}`
      );
      throw new BadRequestException("Formato de email inválido");
    }

    const cleanEmail = email.trim().toLowerCase();

    // ✅ Rate limiting por IP implementado
    const ipRateLimited = this.checkIPRateLimit(clientIP);
    if (ipRateLimited) {
      this.logger.warn(
        `Rate limit exceeded for IP: ${clientIP} - Email: ${cleanEmail}`
      );
      throw new HttpException(
        "Muitas tentativas de login. Tente novamente em 15 minutos.",
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    // ✅ Rate limiting por email implementado
    const emailBlocked = this.checkEmailBlocking(cleanEmail, clientIP);
    if (emailBlocked) {
      this.logger.warn(
        `Email blocked due to suspicious activity: ${cleanEmail} - IP: ${clientIP}`
      );
      throw new HttpException(
        "Conta temporariamente bloqueada devido a atividade suspeita. Tente novamente mais tarde.",
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    // ✅ Validação contra emails descartáveis implementada
    if (this.isDisposableEmail(cleanEmail)) {
      this.logger.warn(
        `Disposable email blocked: ${cleanEmail} - IP: ${clientIP}`
      );
      throw new BadRequestException("Emails temporários não são permitidos");
    }

    // ✅ Validação de força da senha implementada (básica)
    if (password.length < 6) {
      this.logger.warn(
        `Weak password attempt for email: ${cleanEmail} - IP: ${clientIP}`
      );
      throw new BadRequestException("Senha deve ter pelo menos 6 caracteres");
    }

    try {
      const user = await this.authService.validateUser(cleanEmail, password);

      if (user) {
        // ✅ Reset contadores em caso de sucesso
        this.resetFailureCounters(cleanEmail, clientIP);

        const processingTime = Date.now() - startTime;
        this.logger.log(
          `Login bem-sucedido para email: ${cleanEmail} - IP: ${clientIP} (${processingTime}ms)`
        );

        return user;
      } else {
        this.logger.warn(
          `AuthService retornou null para email: ${cleanEmail} - IP: ${clientIP}`
        );
      }

      // ✅ Registrar falha de login
      this.registerFailedAttempt(cleanEmail, clientIP, userAgent);

      this.logger.warn(
        `Login falhado para email: ${cleanEmail} - IP: ${clientIP} - credenciais inválidas`
      );

      return null;
    } catch (error) {
      const processingTime = Date.now() - startTime;

      // Registrar falha em caso de erro também
      this.registerFailedAttempt(cleanEmail, clientIP, userAgent);

      this.logger.error(
        `Erro durante validação de login para ${cleanEmail} - IP: ${clientIP} (${processingTime}ms): ${error.message}`
      );
      throw error;
    }
  }

  // ✅ Rate limiting por IP implementado
  private checkIPRateLimit(ip: string): boolean {
    const now = Date.now();
    const attempt = this.ipAttempts.get(ip);

    if (!attempt) {
      this.ipAttempts.set(ip, {
        count: 1,
        windowStart: now,
        lastAttempt: now,
        blocked: false,
        consecutiveFailures: 0,
      });
      return false;
    }

    // Reset window se expirou
    if (now - attempt.windowStart > this.RATE_LIMIT_WINDOW) {
      attempt.count = 1;
      attempt.windowStart = now;
      attempt.lastAttempt = now;
      attempt.blocked = false;
      return false;
    }

    attempt.count++;
    attempt.lastAttempt = now;

    if (attempt.count > this.MAX_ATTEMPTS_PER_IP) {
      attempt.blocked = true;
      return true;
    }

    return false;
  }

  // ✅ Rate limiting por email implementado
  private checkEmailBlocking(email: string, ip: string): boolean {
    const now = Date.now();
    const activity = this.emailAttempts.get(email);

    if (!activity) {
      this.emailAttempts.set(email, {
        failedAttempts: 0,
        lastFailedAttempt: 0,
        differentIPs: new Set([ip]),
        blocked: false,
      });
      return false;
    }

    // Verificar se ainda está bloqueado
    if (activity.blocked && activity.blockUntil && now < activity.blockUntil) {
      return true;
    }

    // Reset block se expirou
    if (activity.blocked && activity.blockUntil && now >= activity.blockUntil) {
      activity.blocked = false;
      activity.failedAttempts = 0;
      delete activity.blockUntil;
    }

    // Adicionar IP à lista
    activity.differentIPs.add(ip);

    // Verificar múltiplos IPs suspeitos
    if (activity.differentIPs.size >= this.SUSPICIOUS_IP_THRESHOLD) {
      this.logger.warn(
        `Suspicious activity detected for email ${email}: ${activity.differentIPs.size} different IPs`
      );
    }

    return activity.blocked;
  }

  // ✅ Validação de emails descartáveis implementada
  private isDisposableEmail(email: string): boolean {
    const domain = email.split("@")[1]?.toLowerCase();

    if (!domain) return false;

    // Verificar domínios conhecidos
    if (this.SUSPICIOUS_DOMAINS.has(domain)) {
      return true;
    }

    // Verificar patterns suspeitos
    for (const pattern of this.BLOCKED_EMAIL_PATTERNS) {
      if (pattern.test(email) || pattern.test(domain)) {
        return true;
      }
    }

    return false;
  }

  private registerFailedAttempt(
    email: string,
    ip: string,
    userAgent: string
  ): void {
    const now = Date.now();

    // Registrar falha no IP
    const ipAttempt = this.ipAttempts.get(ip);
    if (ipAttempt) {
      ipAttempt.consecutiveFailures++;
    }

    // Registrar falha no email
    let emailActivity = this.emailAttempts.get(email);
    if (!emailActivity) {
      emailActivity = {
        failedAttempts: 0,
        lastFailedAttempt: 0,
        differentIPs: new Set(),
        blocked: false,
      };
      this.emailAttempts.set(email, emailActivity);
    }

    emailActivity.failedAttempts++;
    emailActivity.lastFailedAttempt = now;
    emailActivity.differentIPs.add(ip);

    // Bloquear se exceder limite
    if (emailActivity.failedAttempts >= this.MAX_ATTEMPTS_PER_EMAIL) {
      emailActivity.blocked = true;
      emailActivity.blockUntil = now + this.BLOCK_DURATION;

      this.logger.warn(
        `Email blocked due to ${emailActivity.failedAttempts} failed attempts: ${email} - IP: ${ip} - UA: ${userAgent}`
      );
    }

    // Log atividade suspeita
    if (emailActivity.differentIPs.size >= this.SUSPICIOUS_IP_THRESHOLD) {
      this.logger.error(
        `SECURITY ALERT: Email ${email} accessed from ${emailActivity.differentIPs.size} different IPs: ${Array.from(emailActivity.differentIPs).join(", ")}`
      );
    }
  }

  private resetFailureCounters(email: string, ip: string): void {
    // Reset contadores de IP
    const ipAttempt = this.ipAttempts.get(ip);
    if (ipAttempt) {
      ipAttempt.consecutiveFailures = 0;
      ipAttempt.blocked = false;
    }

    // Reset contadores de email
    const emailActivity = this.emailAttempts.get(email);
    if (emailActivity) {
      emailActivity.failedAttempts = 0;
      emailActivity.blocked = false;
      delete emailActivity.blockUntil;
    }
  }

  private getClientIP(req: any): string {
    const headers = [
      "x-forwarded-for",
      "x-real-ip",
      "x-client-ip",
      "cf-connecting-ip",
    ];

    for (const header of headers) {
      const value = req.get(header);
      if (value) {
        return value.split(",")[0].trim();
      }
    }

    return req.ip || req.connection.remoteAddress || "unknown";
  }

  private cleanupAttempts(): void {
    const now = Date.now();
    let cleaned = 0;

    // Cleanup IP attempts
    for (const [ip, attempt] of this.ipAttempts.entries()) {
      if (now - attempt.lastAttempt > this.RATE_LIMIT_WINDOW * 2) {
        this.ipAttempts.delete(ip);
        cleaned++;
      }
    }

    // Cleanup email attempts
    for (const [email, activity] of this.emailAttempts.entries()) {
      if (
        (!activity.blocked &&
          now - activity.lastFailedAttempt > this.BLOCK_DURATION * 2) ||
        (activity.blockUntil && now > activity.blockUntil + this.BLOCK_DURATION)
      ) {
        this.emailAttempts.delete(email);
        cleaned++;
      }
    }
  }

  // Métodos públicos para monitoramento
  getLoginStats() {
    const now = Date.now();
    const activeIPs = Array.from(this.ipAttempts.values()).filter(
      (attempt) => now - attempt.lastAttempt < this.RATE_LIMIT_WINDOW
    ).length;

    const blockedEmails = Array.from(this.emailAttempts.values()).filter(
      (activity) => activity.blocked
    ).length;

    return {
      activeIPs,
      blockedEmails,
      totalTrackedIPs: this.ipAttempts.size,
      totalTrackedEmails: this.emailAttempts.size,
      rateLimitWindow: this.RATE_LIMIT_WINDOW,
      maxAttemptsPerIP: this.MAX_ATTEMPTS_PER_IP,
      maxAttemptsPerEmail: this.MAX_ATTEMPTS_PER_EMAIL,
      blockDuration: this.BLOCK_DURATION,
    };
  }

  unblockEmail(email: string): boolean {
    const activity = this.emailAttempts.get(email);
    if (activity && activity.blocked) {
      activity.blocked = false;
      activity.failedAttempts = 0;
      delete activity.blockUntil;
      this.logger.log(`Manually unblocked email: ${email}`);
      return true;
    }
    return false;
  }

  unblockIP(ip: string): boolean {
    const attempt = this.ipAttempts.get(ip);
    if (attempt && attempt.blocked) {
      attempt.blocked = false;
      attempt.consecutiveFailures = 0;
      this.logger.log(`Manually unblocked IP: ${ip}`);
      return true;
    }
    return false;
  }
}
