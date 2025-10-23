import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import {
  GROUP_CHAT_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface RemoveGroupChatInput {
  groupChatId: string;
  userId: string; // User who wants to delete the chat (must be admin)
}

export interface RemoveGroupChatOutput {
  message: string;
}

@Injectable()
export class RemoveGroupChatUseCase
  implements UseCase<RemoveGroupChatInput, RemoveGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(input: RemoveGroupChatInput): Promise<RemoveGroupChatOutput> {
    const { groupChatId, userId } = input;

    // Check if group chat exists
    const groupChat = await this.groupChatRepository.getGroupChat(groupChatId);
    if (!groupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
    }

    // Check if user has permission to delete (should be admin)
    const userRole = await this.groupChatMemberRepository.getMemberRole(
      groupChatId,
      userId
    );
    if (!userRole || userRole !== CommunityRole.ADMIN) {
      throw new ForbiddenException("Only admins can delete group chats");
    }

    // Remove the group chat
    await this.groupChatRepository.removeGroupChat(groupChatId);

    return {
      message: `Group chat '${groupChat.name}' deleted successfully`,
    };
  }
}
