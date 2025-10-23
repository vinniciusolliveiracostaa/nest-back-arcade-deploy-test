import { Injectable, Logger } from "@nestjs/common";

export interface IpAttempt {
  count: number;
  lastAttempt: Date;
  blocked: boolean;
  blockedUntil?: Date;
}

@Injectable()
export class IpRateLimiterService {
  private readonly logger = new Logger(IpRateLimiterService.name);
  private readonly ipAttempts = new Map<string, IpAttempt>();
  private readonly maxAttempts = 15;
  private readonly windowMs = 15 * 60 * 1000; // 15 minutos
  private readonly blockDurationMs = 30 * 60 * 1000; // 30 minutos

  constructor() {
    // Limpar cache automaticamente a cada 30 minutos (mesmo tempo do bloqueio)
    setInterval(() => this.cleanup(), 30 * 60 * 1000);
  }

  checkRateLimit(ip: string): {
    allowed: boolean;
    remainingAttempts: number;
    blockedUntil?: Date;
  } {
    const now = new Date();
    const attempt = this.ipAttempts.get(ip);

    // Se não existe tentativa anterior
    if (!attempt) {
      this.ipAttempts.set(ip, {
        count: 1,
        lastAttempt: now,
        blocked: false,
      });
      return { allowed: true, remainingAttempts: this.maxAttempts - 1 };
    }

    // Se está bloqueado, verificar se ainda está no período de bloqueio
    if (attempt.blocked && attempt.blockedUntil) {
      if (now < attempt.blockedUntil) {
        return {
          allowed: false,
          remainingAttempts: 0,
          blockedUntil: attempt.blockedUntil,
        };
      } else {
        // Período de bloqueio expirou, resetar
        attempt.blocked = false;
        attempt.blockedUntil = undefined;
        attempt.count = 0;
      }
    }

    // Verificar se a janela de tempo expirou
    if (now.getTime() - attempt.lastAttempt.getTime() > this.windowMs) {
      attempt.count = 1;
      attempt.lastAttempt = now;
      return { allowed: true, remainingAttempts: this.maxAttempts - 1 };
    }

    // Incrementar contador
    attempt.count++;
    attempt.lastAttempt = now;

    // Verificar se excedeu o limite
    if (attempt.count > this.maxAttempts) {
      attempt.blocked = true;
      attempt.blockedUntil = new Date(now.getTime() + this.blockDurationMs);

      this.logger.warn(
        `IP ${ip} blocked for ${this.blockDurationMs / 1000 / 60} minutes due to excessive login attempts`
      );

      return {
        allowed: false,
        remainingAttempts: 0,
        blockedUntil: attempt.blockedUntil,
      };
    }

    return {
      allowed: true,
      remainingAttempts: this.maxAttempts - attempt.count,
    };
  }

  recordSuccessfulLogin(ip: string): void {
    // Reset tentativas após login bem-sucedido
    this.ipAttempts.delete(ip);
    this.logger.debug(`Successful login from IP ${ip}, attempts reset`);
  }

  blockIp(ip: string, durationMs?: number): void {
    const blockDuration = durationMs || this.blockDurationMs;
    const blockedUntil = new Date(Date.now() + blockDuration);

    this.ipAttempts.set(ip, {
      count: this.maxAttempts + 1,
      lastAttempt: new Date(),
      blocked: true,
      blockedUntil,
    });

    this.logger.warn(
      `IP ${ip} manually blocked until ${blockedUntil.toISOString()}`
    );
  }

  unblockIp(ip: string): void {
    this.ipAttempts.delete(ip);
    this.logger.log(`IP ${ip} unblocked manually`);
  }

  getIpStatus(ip: string): IpAttempt | null {
    return this.ipAttempts.get(ip) || null;
  }

  getBlockedIps(): Array<{ ip: string; blockedUntil: Date; attempts: number }> {
    const blocked = [];

    for (const [ip, attempt] of this.ipAttempts.entries()) {
      if (
        attempt.blocked &&
        attempt.blockedUntil &&
        attempt.blockedUntil > new Date()
      ) {
        blocked.push({
          ip,
          blockedUntil: attempt.blockedUntil,
          attempts: attempt.count,
        });
      }
    }

    return blocked;
  }

  cleanup(): void {
    const now = new Date();
    const expired = [];

    for (const [ip, attempt] of this.ipAttempts.entries()) {
      // Remover tentativas antigas
      if (now.getTime() - attempt.lastAttempt.getTime() > this.windowMs * 2) {
        expired.push(ip);
      }
      // Remover bloqueios expirados
      else if (
        attempt.blocked &&
        attempt.blockedUntil &&
        now > attempt.blockedUntil
      ) {
        expired.push(ip);
      }
    }

    expired.forEach((ip) => this.ipAttempts.delete(ip));

    if (expired.length > 0) {
      this.logger.debug(`Cleaned up ${expired.length} expired IP attempts`);
    }
  }

  getStats() {
    const blocked = this.getBlockedIps();
    return {
      totalTrackedIps: this.ipAttempts.size,
      blockedIps: blocked.length,
      maxAttempts: this.maxAttempts,
      windowMinutes: this.windowMs / 1000 / 60,
      blockDurationMinutes: this.blockDurationMs / 1000 / 60,
    };
  }
}
