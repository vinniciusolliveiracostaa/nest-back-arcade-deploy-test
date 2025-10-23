import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GroupMessageRepository } from "../../domain/repositories/group-message.repository";
import {
  GROUP_CHAT_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
  GROUP_MESSAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface GetGroupMessagesInput {
  groupChatId: string;
  userId: string; // User requesting the messages (must be member)
}

export interface GroupMessageData {
  id: string;
  groupChatId: string;
  userId: string;
  name: string;
  userImageUrl?: string;
  content: string;
  imageUrl?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface GetGroupMessagesOutput {
  messages: GroupMessageData[];
  total: number;
}

@Injectable()
export class GetGroupMessagesUseCase
  implements UseCase<GetGroupMessagesInput, GetGroupMessagesOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository,
    @Inject(GROUP_MESSAGE_REPOSITORY_TOKEN)
    private readonly groupMessageRepository: GroupMessageRepository
  ) {}

  async execute(input: GetGroupMessagesInput): Promise<GetGroupMessagesOutput> {
    const { groupChatId, userId } = input;

    // Check if group chat exists
    const groupChat = await this.groupChatRepository.getGroupChat(groupChatId);
    if (!groupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
    }

    // Check if user is a member (required to view messages)
    const isMember = await this.groupChatMemberRepository.isMember(
      groupChatId,
      userId
    );
    if (!isMember) {
      throw new ForbiddenException("Only group members can view messages");
    }

    // Get all messages for the group
    const messages =
      await this.groupMessageRepository.getGroupMessages(groupChatId);

    return {
      messages: messages.map((message) => ({
        id: message.id,
        groupChatId: message.groupChatId,
        userId: message.userId,
        name: message.user?.name || "Usuário sem nome",
        userImageUrl: message.user?.imageUrl,
        content: message.content,
        imageUrl: message.imageUrl,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
      })),
      total: messages.length,
    };
  }
}
