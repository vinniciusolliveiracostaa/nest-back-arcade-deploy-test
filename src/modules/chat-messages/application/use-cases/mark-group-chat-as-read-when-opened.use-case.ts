import { Injectable, Inject } from "@nestjs/common";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface MarkGroupChatAsReadWhenOpenedRequest {
  userId: string;
  groupId: string;
}

@Injectable()
export class MarkGroupChatAsReadWhenOpenedUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(request: MarkGroupChatAsReadWhenOpenedRequest): Promise<void> {
    const { userId, groupId } = request;

    // Validações básicas
    if (!userId || !groupId) {
      throw new Error("User ID e Group ID são obrigatórios");
    }

    // Marcar grupo como lido quando é aberto
    await this.chatMessageRepository.markGroupChatAsReadWhenOpened(
      userId,
      groupId
    );
  }
}
