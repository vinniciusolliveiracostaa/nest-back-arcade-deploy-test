import { Injectable, Logger } from "@nestjs/common";

export interface CachedToken {
  userId: string;
  isValid: boolean;
  expiresAt: Date;
  cachedAt: Date;
}

@Injectable()
export class TokenCacheService {
  private readonly logger = new Logger(TokenCacheService.name);
  private readonly tokenCache = new Map<string, CachedToken>();
  private readonly blacklistedTokens = new Set<string>();
  private readonly cacheTimeout = 5 * 60 * 1000; // 5 minutos

  isTokenCached(token: string): boolean {
    const cached = this.tokenCache.get(token);
    if (!cached) return false;

    // Verificar se o cache expirou
    if (Date.now() - cached.cachedAt.getTime() > this.cacheTimeout) {
      this.tokenCache.delete(token);
      return false;
    }

    return true;
  }

  getCachedToken(token: string): CachedToken | null {
    if (!this.isTokenCached(token)) return null;
    return this.tokenCache.get(token) || null;
  }

  cacheToken(token: string, tokenData: Omit<CachedToken, "cachedAt">): void {
    this.tokenCache.set(token, {
      ...tokenData,
      cachedAt: new Date(),
    });

    // Limpar cache antigo
    this.cleanupExpiredCache();
  }

  invalidateToken(token: string): void {
    this.tokenCache.delete(token);
    this.blacklistedTokens.add(token);
    this.logger.log(
      `Token invalidated and blacklisted: ${token.substring(0, 10)}...`
    );
  }

  isTokenBlacklisted(token: string): boolean {
    return this.blacklistedTokens.has(token);
  }

  private cleanupExpiredCache(): void {
    const now = Date.now();
    const expired = [];

    for (const [token, cached] of this.tokenCache.entries()) {
      if (now - cached.cachedAt.getTime() > this.cacheTimeout) {
        expired.push(token);
      }
    }

    expired.forEach((token) => this.tokenCache.delete(token));

    if (expired.length > 0) {
      this.logger.debug(`Cleaned up ${expired.length} expired cached tokens`);
    }
  }

  getCacheStats() {
    return {
      cachedTokens: this.tokenCache.size,
      blacklistedTokens: this.blacklistedTokens.size,
      cacheTimeout: this.cacheTimeout,
    };
  }
}
