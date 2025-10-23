import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GroupChatJoinRequestRepository } from "../../domain/repositories/group-chat-join-request.repository";
import { GroupChatJoinRequest } from "../../domain/entities/group-chat-join-request.entity";
import {
  GROUP_CHAT_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
  GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface RequestToJoinGroupChatInput {
  groupChatId: string;
  userId: string;
  message?: string;
}

export interface RequestToJoinGroupChatOutput {
  joinRequest?: {
    id: string;
    groupChatId: string;
    userId: string;
    message?: string;
    status: string;
    createdAt: Date;
  };
  member?: {
    id: string;
    userId: string;
    groupChatId: string;
    role: string;
    joinedAt: Date;
  };
  message: string;
}

@Injectable()
export class RequestToJoinGroupChatUseCase
  implements UseCase<RequestToJoinGroupChatInput, RequestToJoinGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository,
    @Inject(GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN)
    private readonly groupChatJoinRequestRepository: GroupChatJoinRequestRepository
  ) {}

  async execute(
    input: RequestToJoinGroupChatInput
  ): Promise<RequestToJoinGroupChatOutput> {
    const { groupChatId, userId, message } = input;

    // Check if group chat exists
    const groupChat = await this.groupChatRepository.getGroupChat(groupChatId);
    if (!groupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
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

    // Check if user already has a pending request
    const existingRequest =
      await this.groupChatJoinRequestRepository.findPendingRequest(
        groupChatId,
        userId
      );
    if (existingRequest) {
      throw new ConflictException(
        "User already has a pending request for this group chat"
      );
    }

    // If group chat is public, user can join directly
    if (groupChat.isPublic) {
      const member = await this.groupChatMemberRepository.joinGroupChat(
        groupChatId,
        userId
      );
      return {
        member: {
          id: member.id,
          userId: member.userId,
          groupChatId: member.groupChatId,
          role: member.role,
          joinedAt: member.createdAt,
        },
        message: "Successfully joined the public group chat",
      };
    }

    // Create join request for private group
    const joinRequest = GroupChatJoinRequest.create({
      groupChatId,
      userId,
      message,
    });

    const savedRequest =
      await this.groupChatJoinRequestRepository.save(joinRequest);

    return {
      joinRequest: {
        id: savedRequest.id,
        groupChatId: savedRequest.groupChatId,
        userId: savedRequest.userId,
        message: savedRequest.message,
        status: savedRequest.status,
        createdAt: savedRequest.createdAt,
      },
      message: "Join request submitted successfully and is pending approval",
    };
  }
}
