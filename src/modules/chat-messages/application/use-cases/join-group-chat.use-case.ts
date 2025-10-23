import { Injectable, Inject, ConflictException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GROUP_CHAT_MEMBER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface JoinGroupChatInput {
  groupChatId: string;
  userId: string;
}

export interface JoinGroupChatOutput {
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
export class JoinGroupChatUseCase
  implements UseCase<JoinGroupChatInput, JoinGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(input: JoinGroupChatInput): Promise<JoinGroupChatOutput> {
    const { groupChatId, userId } = input;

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

    // Join the group chat
    const member = await this.groupChatMemberRepository.joinGroupChat(
      groupChatId,
      userId
    );

    return {
      message: "Successfully joined group chat",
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
