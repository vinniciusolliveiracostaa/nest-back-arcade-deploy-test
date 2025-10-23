import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import {
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
  GROUP_CHAT_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface RemoveGroupChatMemberInput {
  groupChatId: string;
  userId: string; // User to be removed
  adminUserId: string; // User performing the action (must be admin)
}

export interface RemoveGroupChatMemberOutput {
  message: string;
}

@Injectable()
export class RemoveGroupChatMemberUseCase
  implements UseCase<RemoveGroupChatMemberInput, RemoveGroupChatMemberOutput>
{
  constructor(
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository,
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository
  ) {}

  async execute(
    input: RemoveGroupChatMemberInput
  ): Promise<RemoveGroupChatMemberOutput> {
    const { groupChatId, userId, adminUserId } = input;

    // Check if group chat exists
    const groupChat = await this.groupChatRepository.getGroupChat(groupChatId);
    if (!groupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
    }

    // Check if admin has permission
    const adminRole = await this.groupChatMemberRepository.getMemberRole(
      groupChatId,
      adminUserId
    );
    if (
      !adminRole ||
      (adminRole !== CommunityRole.ADMIN &&
        adminRole !== CommunityRole.MODERATOR)
    ) {
      throw new ForbiddenException(
        "Only admins or moderators can remove members"
      );
    }

    // Check if user is a member
    const isMember = await this.groupChatMemberRepository.isMember(
      groupChatId,
      userId
    );
    if (!isMember) {
      throw new NotFoundException("User is not a member of this group chat");
    }

    // Check if trying to remove another admin (only admins can remove admins)
    const userRole = await this.groupChatMemberRepository.getMemberRole(
      groupChatId,
      userId
    );
    if (userRole === CommunityRole.ADMIN && adminRole !== CommunityRole.ADMIN) {
      throw new ForbiddenException("Only admins can remove other admins");
    }

    // Remove the member
    await this.groupChatMemberRepository.removeGroupChatMember(
      groupChatId,
      userId
    );

    return {
      message: "Member removed successfully from the group chat",
    };
  }
}
