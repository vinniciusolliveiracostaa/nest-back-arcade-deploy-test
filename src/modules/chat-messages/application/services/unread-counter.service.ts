import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { CacheService } from "../../../../shared/infrastructure/services/cache.service";

@Injectable()
export class UnreadCounterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: CacheService
  ) {}

  async execute(receiverId: string, senderId: string): Promise<number> {
    try {
      // Usar upsert para incrementar ou criar contador
      const counter = await this.prisma.chatUnreadCounter.upsert({
        where: {
          userId_otherUserId: {
            userId: receiverId,
            otherUserId: senderId,
          },
        },
        update: {
          unreadCount: { increment: 1 },
          lastMessageAt: new Date(),
        },
        create: {
          userId: receiverId,
          otherUserId: senderId,
          unreadCount: 1,
          lastMessageAt: new Date(),
        },
      });

      // Atualizar cache assincronamente
      setImmediate(async () => {
        await this.cacheService.setUnreadCount(
          receiverId,
          senderId,
          counter.unreadCount
        );
      });

      return counter.unreadCount;
    } catch (error) {
      // Em caso de erro, tentar incrementar no cache
      const cachedCount = await this.cacheService.incrementUnreadCount(
        receiverId,
        senderId
      );
      return cachedCount || 1;
    }
  }
}
