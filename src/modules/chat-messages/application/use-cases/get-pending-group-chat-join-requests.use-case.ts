import { Injectable, Inject, ForbiddenException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatJoinRequestRepository } from "../../domain/repositories/group-chat-join-request.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import {
  GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface GetPendingGroupChatJoinRequestsInput {
  groupChatId: string;
  adminUserId: string;
}

export interface PendingJoinRequestData {
  id: string;
  groupChatId: string;
  userId: string;
  message?: string;
  status: string;
  createdAt: Date;
}

export interface GetPendingGroupChatJoinRequestsOutput {
  requests: PendingJoinRequestData[];
  count: number;
  message: string;
}

@Injectable()
export class GetPendingGroupChatJoinRequestsUseCase
  implements
    UseCase<
      GetPendingGroupChatJoinRequestsInput,
      GetPendingGroupChatJoinRequestsOutput
    >
{
  constructor(
    @Inject(GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN)
    private readonly groupChatJoinRequestRepository: GroupChatJoinRequestRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(
    input: GetPendingGroupChatJoinRequestsInput
  ): Promise<GetPendingGroupChatJoinRequestsOutput> {
    const { groupChatId, adminUserId } = input;

    // Check if admin has permission to view requests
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
        "Only admins or moderators can view join requests"
      );
    }

    // Get pending requests
    const pendingRequests =
      await this.groupChatJoinRequestRepository.findPendingRequestsByGroupChatId(
        groupChatId
      );

    return {
      requests: pendingRequests.map((request) => ({
        id: request.id,
        groupChatId: request.groupChatId,
        userId: request.userId,
        message: request.message,
        status: request.status,
        createdAt: request.createdAt,
      })),
      count: pendingRequests.length,
      message: `Found ${pendingRequests.length} pending join requests`,
    };
  }
}
