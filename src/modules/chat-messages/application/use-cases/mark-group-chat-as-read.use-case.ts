import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface MarkGroupChatAsReadInput {
  userId: string;
  groupChatId: string;
}

export interface MarkGroupChatAsReadOutput {
  message: string;
  groupChatId: string;
  unreadCount: number;
  markedAt: Date;
}

@Injectable()
export class MarkGroupChatAsReadUseCase
  implements UseCase<MarkGroupChatAsReadInput, MarkGroupChatAsReadOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(
    input: MarkGroupChatAsReadInput
  ): Promise<MarkGroupChatAsReadOutput> {
    const { userId, groupChatId } = input;

    // Marcar mensagens do grupo como lidas
    await this.chatMessageRepository.markGroupAsRead(userId, groupChatId);

    // Obter contagem atualizada de não lidas
    const unreadCounts =
      await this.chatMessageRepository.getAdvancedUnreadCountsForUser(userId);
    const groupKey = `group_${groupChatId}`;
    const currentUnreadCount = unreadCounts[groupKey] || 0;

    return {
      message: "Grupo marcado como lido com sucesso",
      groupChatId,
      unreadCount: currentUnreadCount,
      markedAt: new Date(),
    };
  }
}
