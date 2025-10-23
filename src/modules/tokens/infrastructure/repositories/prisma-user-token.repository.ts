import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { UserTokenRepository } from "../../domain/repositories/user-token.repository";

@Injectable()
export class PrismaUserTokenRepository implements UserTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getUserTokenBalance(userId: string): Promise<number> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { tokens: true },
    });

    return user?.tokens || 0;
  }

  async updateUserTokenBalance(
    userId: string,
    newBalance: number
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokens: newBalance },
    });
  }

  async incrementUserTokens(userId: string, amount: number): Promise<number> {
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { tokens: { increment: amount } },
      select: { tokens: true },
    });

    return updatedUser.tokens;
  }

  async decrementUserTokens(userId: string, amount: number): Promise<number> {
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { tokens: { decrement: amount } },
      select: { tokens: true },
    });

    return updatedUser.tokens;
  }
}
