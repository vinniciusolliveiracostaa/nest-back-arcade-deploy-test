import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GROUP_CHAT_MEMBER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface LeaveGroupChatInput {
  groupChatId: string;
  userId: string;
}

export interface LeaveGroupChatOutput {
  message: string;
}

@Injectable()
export class LeaveGroupChatUseCase
  implements UseCase<LeaveGroupChatInput, LeaveGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(input: LeaveGroupChatInput): Promise<LeaveGroupChatOutput> {
    const { groupChatId, userId } = input;

    // Check if user is a member
    const isMember = await this.groupChatMemberRepository.isMember(
      groupChatId,
      userId
    );
    if (!isMember) {
      throw new NotFoundException("User is not a member of this group chat");
    }

    // Leave the group chat
    await this.groupChatMemberRepository.leaveGroupChat(groupChatId, userId);

    return {
      message: "Successfully left the group chat",
    };
  }
}
