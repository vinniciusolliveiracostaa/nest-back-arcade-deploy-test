import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ChatMessage } from "../../domain/entities/chat-message.entity";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface SendMessageInput {
  senderId: string;
  receiverId: string;
  content: string;
  imageUrl?: string;
}

export interface SendMessageOutput {
  message: ChatMessage;
}

@Injectable()
export class SendMessageUseCase
  implements UseCase<SendMessageInput, SendMessageOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(input: SendMessageInput): Promise<SendMessageOutput> {
    const message = await this.chatMessageRepository.sendMessage(
      input.senderId,
      input.receiverId,
      input.content,
      input.imageUrl
    );

    return { message };
  }
}
