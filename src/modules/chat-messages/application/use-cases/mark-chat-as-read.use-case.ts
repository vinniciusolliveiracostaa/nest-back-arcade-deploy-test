import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface MarkChatAsReadInput {
  userId: string;
  otherUserId: string;
}

export interface MarkChatAsReadOutput {
  message: string;
  chatId: string;
  unreadCount: number;
  markedAt: Date;
}

@Injectable()
export class MarkChatAsReadUseCase
  implements UseCase<MarkChatAsReadInput, MarkChatAsReadOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(input: MarkChatAsReadInput): Promise<MarkChatAsReadOutput> {
    const { userId, otherUserId } = input;

    // Marcar mensagens como lidas
    await this.chatMessageRepository.markAsRead(userId, otherUserId);

    // Obter contagem atualizada de não lidas
    const unreadCounts =
      await this.chatMessageRepository.getAdvancedUnreadCountsForUser(userId);
    const chatKey = this.getChatKey(userId, otherUserId);
    const currentUnreadCount = unreadCounts[chatKey] || 0;

    return {
      message: "Chat marcado como lido com sucesso",
      chatId: chatKey,
      unreadCount: currentUnreadCount,
      markedAt: new Date(),
    };
  }

  private getChatKey(userId1: string, userId2: string): string {
    const sortedIds = [userId1, userId2].sort();
    return `${sortedIds[0]}_${sortedIds[1]}`;
  }
}
