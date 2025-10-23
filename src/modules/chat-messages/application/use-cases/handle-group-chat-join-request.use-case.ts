import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatJoinRequestRepository } from "../../domain/repositories/group-chat-join-request.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { CreateNotificationUseCase } from "../../../firebase-notification/application/use-cases/create-notification.use-case";
import { TargetType, NotificationType } from "../../../firebase-notification/domain/entities/notification.entity";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import { JoinRequestStatus } from "../../domain/entities/group-chat-join-request.entity";
import {
  GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
  GROUP_CHAT_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface HandleGroupChatJoinRequestInput {
  requestId: string;
  adminUserId: string;
  approve: boolean;
}

export interface HandleGroupChatJoinRequestOutput {
  joinRequest: {
    id: string;
    groupChatId: string;
    userId: string;
    status: string;
    reviewedBy: string;
    reviewedAt: Date;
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
export class HandleGroupChatJoinRequestUseCase
  implements
    UseCase<HandleGroupChatJoinRequestInput, HandleGroupChatJoinRequestOutput>
{
  constructor(
    @Inject(GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN)
    private readonly groupChatJoinRequestRepository: GroupChatJoinRequestRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository,
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    private readonly createNotification: CreateNotificationUseCase,
  ) {}

  async execute(
    input: HandleGroupChatJoinRequestInput
  ): Promise<HandleGroupChatJoinRequestOutput> {
    const { requestId, adminUserId, approve } = input;

    // Find the join request
    const joinRequest =
      await this.groupChatJoinRequestRepository.findByRequestId(requestId);
    if (!joinRequest) {
      throw new NotFoundException(
        `Join request with ID ${requestId} not found`
      );
    }

    // Check if request is still pending
    if (!joinRequest.isPending()) {
      throw new ForbiddenException(
        `Join request has already been ${joinRequest.status.toLowerCase()}`
      );
    }

    // Check if admin has permission to handle requests
    const adminRole = await this.groupChatMemberRepository.getMemberRole(
      joinRequest.groupChatId,
      adminUserId
    );
    if (
      !adminRole ||
      (adminRole !== CommunityRole.ADMIN &&
        adminRole !== CommunityRole.MODERATOR)
    ) {
      throw new ForbiddenException(
        "Only admins or moderators can handle join requests"
      );
    }

    // Update request status
    const updatedRequest =
      await this.groupChatJoinRequestRepository.updateStatus(
        requestId,
        approve ? JoinRequestStatus.APPROVED : JoinRequestStatus.REJECTED,
        adminUserId
      );

    let member: any = undefined;

    // If approved, add user to group
    if (approve) {
      member = await this.groupChatMemberRepository.joinGroupChat(
        joinRequest.groupChatId,
        joinRequest.userId
      );
    }

    // NOTIFICAR O USUÁRIO SOBRE A DECISÃO
    this.notifyUserAboutDecision(
      joinRequest.userId,
      joinRequest.groupChatId,
      approve,
      adminUserId
    ).catch(error => {
      console.error(`Erro ao notificar usuário ${joinRequest.userId}:`, error)
    });

    return {
      joinRequest: {
        id: updatedRequest.id,
        groupChatId: updatedRequest.groupChatId,
        userId: updatedRequest.userId,
        status: updatedRequest.status,
        reviewedBy: updatedRequest.reviewedBy!,
        reviewedAt: updatedRequest.reviewedAt!,
      },
      member: member
        ? {
            id: member.id,
            userId: member.userId,
            groupChatId: member.groupChatId,
            role: member.role,
            joinedAt: member.createdAt,
          }
        : undefined,
      message: approve
        ? "Join request approved and user added to group"
        : "Join request rejected",
    };
  }

  private async notifyUserAboutDecision(
    userId: string,
    groupChatId: string,
    approved: boolean,
    reviewerId: string,
  ): Promise<void> {
    try {
      // Busca informações do grupo para incluir na notificação
      const groupChat = await this.groupChatRepository.findById(groupChatId);
      const groupName = groupChat?.name || 'um grupo';

      if (approved) {
        // Notifica aprovação
        await this.createNotification.execute({
          targetId: userId,
          targetType: TargetType.USER,
          type: NotificationType.JOIN_APPROVED,
          content: `Sua solicitação para entrar em "${groupName}" foi aprovada!`,
          senderId: reviewerId,
          entityId: groupChatId,
          entityType: 'GROUP',
        });
      } else {
        // Notifica rejeição
        await this.createNotification.execute({
          targetId: userId,
          targetType: TargetType.USER,
          type: NotificationType.JOIN_REJECTED,
          content: `Sua solicitação para entrar em "${groupName}" foi recusada`,
          senderId: reviewerId,
          entityId: groupChatId,
          entityType: 'GROUP',
        });
      }

      console.log(`Notificação de ${approved ? 'aprovação' : 'rejeição'} enviada para ${userId}`);
    } catch (error) {
      console.error('Erro ao notificar usuário sobre decisão:', error);
      throw error;
    }
  }
}