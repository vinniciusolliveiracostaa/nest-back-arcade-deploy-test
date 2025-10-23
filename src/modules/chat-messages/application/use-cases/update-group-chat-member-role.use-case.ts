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

export interface UpdateGroupChatMemberRoleInput {
  groupChatId: string;
  userId: string; // User whose role will be updated
  newRole: CommunityRole; // New role for the user
  adminUserId: string; // User performing the action (must be admin)
}

export interface UpdateGroupChatMemberRoleOutput {
  member: {
    id: string;
    userId: string;
    groupChatId: string;
    role: string;
    joinedAt: Date;
  };
  message: string;
}

@Injectable()
export class UpdateGroupChatMemberRoleUseCase
  implements
    UseCase<UpdateGroupChatMemberRoleInput, UpdateGroupChatMemberRoleOutput>
{
  constructor(
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository,
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository
  ) {}

  async execute(
    input: UpdateGroupChatMemberRoleInput
  ): Promise<UpdateGroupChatMemberRoleOutput> {
    const { groupChatId, userId, newRole, adminUserId } = input;

    // Check if group chat exists
    const groupChat = await this.groupChatRepository.getGroupChat(groupChatId);
    if (!groupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
    }

    // Check if admin has permission (only admins can change roles)
    const adminRole = await this.groupChatMemberRepository.getMemberRole(
      groupChatId,
      adminUserId
    );
    if (!adminRole || adminRole !== CommunityRole.ADMIN) {
      throw new ForbiddenException("Only admins can change member roles");
    }

    // Check if user is a member
    const isMember = await this.groupChatMemberRepository.isMember(
      groupChatId,
      userId
    );
    if (!isMember) {
      throw new NotFoundException("User is not a member of this group chat");
    }

    // Get current role
    const currentRole = await this.groupChatMemberRepository.getMemberRole(
      groupChatId,
      userId
    );
    if (currentRole === newRole) {
      throw new ForbiddenException(`User already has the role: ${newRole}`);
    }

    // Update the member role
    const updatedMember =
      await this.groupChatMemberRepository.updateGroupChatMemberRole(
        groupChatId,
        userId,
        newRole
      );

    return {
      member: {
        id: updatedMember.id,
        userId: updatedMember.userId,
        groupChatId: updatedMember.groupChatId,
        role: updatedMember.role,
        joinedAt: updatedMember.createdAt,
      },
      message: `Member role updated to ${newRole} successfully`,
    };
  }
}
