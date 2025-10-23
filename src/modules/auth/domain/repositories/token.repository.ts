export interface TokenRepository {
  saveBlacklistedToken(
    token: string,
    expiresAt: Date,
    userId?: string
  ): Promise<void>;
  isTokenBlacklisted(token: string): Promise<boolean>;
  saveRefreshToken(
    userId: string,
    refreshToken: string,
    expiresAt: Date
  ): Promise<void>;
  findRefreshToken(
    token: string
  ): Promise<{ userId: string; expiresAt: Date } | null>;
  deleteRefreshToken(token: string): Promise<void>;
  deleteAllRefreshTokensForUser(userId: string): Promise<void>;
  cleanupExpiredTokens(): Promise<void>;
}
