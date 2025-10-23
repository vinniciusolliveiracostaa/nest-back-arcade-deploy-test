import { Injectable } from "@nestjs/common";
import { PrismaAdapter } from "../../../../shared/infrastructure/adapters/database/prisma.adapter";
import { TokenRepository } from "../../domain/repositories/token.repository";

@Injectable()
export class PrismaTokenRepository
  extends PrismaAdapter
  implements TokenRepository
{
  async saveBlacklistedToken(
    token: string,
    expiresAt: Date,
    userId?: string
  ): Promise<void> {
    // Extrair userId do token se não fornecido
    let tokenUserId = userId;
    if (!tokenUserId) {
      try {
        // Decodificar o token JWT para obter o userId
        const payload = JSON.parse(
          Buffer.from(token.split(".")[1], "base64").toString()
        );
        tokenUserId = payload.sub || payload.userId;
      } catch {
        tokenUserId = "unknown"; // Fallback se não conseguir decodificar
      }
    }

    await this.prisma.invalidatedToken.create({
      data: {
        token,
        userId: tokenUserId,
        expiresAt,
      },
    });
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const blacklistedToken = await this.prisma.invalidatedToken.findUnique({
      where: { token },
    });

    return !!blacklistedToken;
  }

  async saveRefreshToken(
    userId: string,
    refreshToken: string,
    expiresAt: Date
  ): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt,
      },
    });
  }

  async findRefreshToken(
    token: string
  ): Promise<{ userId: string; expiresAt: Date } | null> {
    const refreshToken = await this.prisma.refreshToken.findUnique({
      where: { token },
    });

    if (!refreshToken) return null;

    return {
      userId: refreshToken.userId,
      expiresAt: refreshToken.expiresAt,
    };
  }

  async deleteRefreshToken(token: string): Promise<void> {
    await this.prisma.refreshToken.delete({
      where: { token },
    });
  }

  async deleteAllRefreshTokensForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });
  }

  async cleanupExpiredTokens(): Promise<void> {
    const now = new Date();

    // Remover tokens invalidados expirados
    await this.prisma.invalidatedToken.deleteMany({
      where: {
        expiresAt: {
          lt: now,
        },
      },
    });

    // Remover refresh tokens expirados
    await this.prisma.refreshToken.deleteMany({
      where: {
        expiresAt: {
          lt: now,
        },
      },
    });
  }
}
