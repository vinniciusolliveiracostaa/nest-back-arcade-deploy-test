import { Injectable, Inject } from "@nestjs/common";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface MarkChatAsReadWhenOpenedRequest {
  userId: string;
  otherUserId: string;
}

@Injectable()
export class MarkChatAsReadWhenOpenedUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(request: MarkChatAsReadWhenOpenedRequest): Promise<void> {
    const { userId, otherUserId } = request;

    // Validações básicas
    if (!userId || !otherUserId) {
      throw new Error("User IDs são obrigatórios");
    }

    if (userId === otherUserId) {
      throw new Error("Não é possível abrir chat consigo mesmo");
    }

    // Marcar como lido quando o chat é aberto
    await this.chatMessageRepository.markChatAsReadWhenOpened(
      userId,
      otherUserId
    );
  }
}
