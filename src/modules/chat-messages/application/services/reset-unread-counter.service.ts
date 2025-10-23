import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { CacheService } from "../../../../shared/infrastructure/services/cache.service";

@Injectable()
export class ResetUnreadCounterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: CacheService
  ) {}

  async execute(userId: string, otherUserId: string): Promise<void> {
    try {
      // Resetar contador no banco
      await this.prisma.chatUnreadCounter.upsert({
        where: {
          userId_otherUserId: {
            userId,
            otherUserId,
          },
        },
        update: {
          unreadCount: 0,
        },
        create: {
          userId,
          otherUserId,
          unreadCount: 0,
        },
      });

      // Resetar cache assincronamente
      setImmediate(async () => {
        await this.cacheService.resetUnreadCount(userId, otherUserId);
      });
    } catch (error) {
      // Em caso de erro, tentar resetar no cache
      await this.cacheService.resetUnreadCount(userId, otherUserId);
    }
  }
}
