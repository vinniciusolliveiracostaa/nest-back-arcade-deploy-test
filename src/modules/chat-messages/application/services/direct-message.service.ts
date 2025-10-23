import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { CacheService } from "../../../../shared/infrastructure/services/cache.service";
import { UnreadCounterService } from "./unread-counter.service";

export interface SendMessageWithCounterInput {
  senderId: string;
  receiverId: string;
  content: string;
  imageUrl?: string;
}

export interface SendMessageWithCounterOutput {
  message: any;
  unreadCount: number;
}

@Injectable()
export class DirectMessageService {
  private readonly logger = new Logger(DirectMessageService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: CacheService,
    private readonly unreadCounterService: UnreadCounterService
  ) {}

  async execute(
    input: SendMessageWithCounterInput
  ): Promise<SendMessageWithCounterOutput> {
    try {
      // Usar transação para garantir consistência
      const result = await this.prisma.$transaction(async (tx) => {
        // 1. Criar mensagem
        const message = await tx.message.create({
          data: {
            senderId: input.senderId,
            receiverId: input.receiverId,
            content: input.content,
            imageUrl: input.imageUrl,
            isRead: false,
          },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                profileImage: true,
              },
            },
          },
        });

        return message;
      });

      // 2. Incrementar contador (fora da transação para performance)
      const unreadCount = await this.unreadCounterService.execute(
        input.receiverId,
        input.senderId
      );

      // 3. Invalidar cache assincronamente
      setImmediate(async () => {
        await this.cacheService.invalidateChatOverview(input.senderId);
        await this.cacheService.invalidateChatOverview(input.receiverId);
        await this.cacheService.invalidateMessages(
          input.senderId,
          input.receiverId
        );
      });

      this.logger.log(`Message sent: ${input.senderId} → ${input.receiverId}`);

      return {
        message: result,
        unreadCount,
      };
    } catch (error) {
      this.logger.error(`Error sending optimized message: ${error.message}`);
      throw error;
    }
  }
}
