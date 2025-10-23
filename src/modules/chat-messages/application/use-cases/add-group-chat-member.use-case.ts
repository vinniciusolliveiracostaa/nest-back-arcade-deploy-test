import {
  Injectable,
  Inject,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import {
  GroupChatMember,
  CommunityRole,
} from "../../domain/entities/group-chat-member.entity";
import {
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
  GROUP_CHAT_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface AddGroupChatMemberInput {
  groupChatId: string;
  userId: string; // User to be added
  adminUserId: string; // User performing the action (must be admin)
  role?: CommunityRole; // Role for the new member (default: MEMBER)
}

export interface AddGroupChatMemberOutput {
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
export class AddGroupChatMemberUseCase
  implements UseCase<AddGroupChatMemberInput, AddGroupChatMemberOutput>
{
  constructor(
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository,
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository
  ) {}

  async execute(
    input: AddGroupChatMemberInput
  ): Promise<AddGroupChatMemberOutput> {
    const {
      groupChatId,
      userId,
      adminUserId,
      role = CommunityRole.MEMBER,
    } = input;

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
      throw new ForbiddenException("Only admins or moderators can add members");
    }

    // Check if user is already a member
    const isMember = await this.groupChatMemberRepository.isMember(
      groupChatId,
      userId
    );
    if (isMember) {
      throw new ConflictException(
        "User is already a member of this group chat"
      );
    }

    // Create and add the member
    const memberData = GroupChatMember.create({
      userId,
      groupChatId,
      role,
    });

    const member =
      await this.groupChatMemberRepository.addGroupChatMember(memberData);

    return {
      message: "Member added to group chat successfully.",
      member: {
        id: member.id,
        userId: member.userId,
        groupChatId: member.groupChatId,
        role: member.role,
        joinedAt: member.createdAt,
      },
    };
  }
}
