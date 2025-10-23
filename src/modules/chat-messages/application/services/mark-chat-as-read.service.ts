import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { CacheService } from "../../../../shared/infrastructure/services/cache.service";
import { ResetUnreadCounterService } from "./reset-unread-counter.service";

export interface MarkChatAsReadWithCounterInput {
  userId: string;
  otherUserId: string;
}

@Injectable()
export class MarkChatAsReadService {
  private readonly logger = new Logger(MarkChatAsReadService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: CacheService,
    private readonly resetUnreadCounterService: ResetUnreadCounterService
  ) {}

  async execute(input: MarkChatAsReadWithCounterInput): Promise<void> {
    try {
      // Usar transação para garantir consistência
      await this.prisma.$transaction(async (tx) => {
        // 1. Marcar mensagens como lidas
        await tx.message.updateMany({
          where: {
            senderId: input.otherUserId,
            receiverId: input.userId,
            isRead: false,
          },
          data: {
            isRead: true,
          },
        });
      });

      // 2. Resetar contador (fora da transação para performance)
      await this.resetUnreadCounterService.execute(
        input.userId,
        input.otherUserId
      );

      // 3. Invalidar cache assincronamente
      setImmediate(async () => {
        await this.cacheService.invalidateChatOverview(input.userId);
        await this.cacheService.invalidateMessages(
          input.userId,
          input.otherUserId
        );
      });

      this.logger.log(
        `Messages marked as read: ${input.userId} ← ${input.otherUserId}`
      );
    } catch (error) {
      this.logger.error(
        `Error marking optimized chat as read: ${error.message}`
      );
      throw error;
    }
  }
}
