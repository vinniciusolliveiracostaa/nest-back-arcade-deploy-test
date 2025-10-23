import { Injectable, Inject, ForbiddenException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupMessage } from "../../domain/entities/group-message.entity";
import { GroupMessageRepository } from "../../domain/repositories/group-message.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import {
  GROUP_MESSAGE_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface SendGroupMessageInput {
  senderId: string;
  groupChatId: string;
  content: string;
  imageUrl?: string;
}

export interface SendGroupMessageOutput {
  message: GroupMessage;
}

@Injectable()
export class SendGroupMessageUseCase
  implements UseCase<SendGroupMessageInput, SendGroupMessageOutput>
{
  constructor(
    @Inject(GROUP_MESSAGE_REPOSITORY_TOKEN)
    private readonly groupMessageRepository: GroupMessageRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(input: SendGroupMessageInput): Promise<SendGroupMessageOutput> {
    // Verificar se o usuário é membro do grupo
    const isMember = await this.groupChatMemberRepository.isMember(
      input.groupChatId,
      input.senderId
    );

    if (!isMember) {
      throw new ForbiddenException(
        "You must be a member of this group chat to send messages"
      );
    }

    const groupMessage = GroupMessage.create({
      userId: input.senderId,
      groupChatId: input.groupChatId,
      content: input.content,
      imageUrl: input.imageUrl,
    });

    const sentMessage =
      await this.groupMessageRepository.sendGroupMessage(groupMessage);

    return { message: sentMessage };
  }
}
