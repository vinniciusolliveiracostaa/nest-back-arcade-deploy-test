import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface HandleJoinRequestInput {
  adminUserId: string;
  requestId: string;
  approve: boolean;
}

export interface HandleJoinRequestOutput {
  message: string;
  joinRequest: {
    id: string;
    userId: string;
    communityId: string;
    status: string;
    updatedAt: Date;
  };
  membership?: {
    userId: string;
    communityId: string;
    role: string;
    joinedAt: Date;
  };
}

@Injectable()
export class HandleJoinRequestUseCase
  implements UseCase<HandleJoinRequestInput, HandleJoinRequestOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(
    input: HandleJoinRequestInput
  ): Promise<HandleJoinRequestOutput> {
    // Buscar a solicitação de entrada
    const joinRequest = await this.prisma.communityJoinRequest.findUnique({
      where: { id: input.requestId },
      include: {
        community: true,
        user: true,
      },
    });

    if (!joinRequest) {
      throw new NotFoundException("Solicitação de entrada não encontrada");
    }

    // Verificar se a solicitação está pendente
    if (joinRequest.status !== "PENDING") {
      throw new BadRequestException("Esta solicitação já foi processada");
    }

    // Verificar se o admin tem permissão (deve ser admin ou moderator da comunidade)
    const adminMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.adminUserId,
          communityId: joinRequest.communityId,
        },
      },
    });

    if (!adminMember || !["ADMIN", "MODERATOR"].includes(adminMember.role)) {
      throw new ForbiddenException(
        "Apenas administradores e moderadores podem gerenciar solicitações de entrada"
      );
    }

    // Verificar se o usuário já é membro (dupla verificação)
    const existingMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: joinRequest.userId,
          communityId: joinRequest.communityId,
        },
      },
    });

    if (existingMember) {
      // Atualizar status para aprovado se já é membro
      const updatedRequest = await this.prisma.communityJoinRequest.update({
        where: { id: input.requestId },
        data: { status: "APPROVED" },
      });

      return {
        message: "Usuário já é membro da comunidade",
        joinRequest: {
          id: updatedRequest.id,
          userId: updatedRequest.userId,
          communityId: updatedRequest.communityId,
          status: updatedRequest.status,
          updatedAt: updatedRequest.updatedAt,
        },
      };
    }

    const newStatus = input.approve ? "APPROVED" : "REJECTED";
    let membership = undefined;

    // Usar transação para garantir consistência
    const result = await this.prisma.$transaction(async (tx) => {
      // Atualizar status da solicitação
      const updatedRequest = await tx.communityJoinRequest.update({
        where: { id: input.requestId },
        data: { status: newStatus },
      });

      // Se aprovado, criar membership
      if (input.approve) {
        membership = await tx.communityMember.create({
          data: {
            userId: joinRequest.userId,
            communityId: joinRequest.communityId,
            role: "MEMBER",
          },
        });

        // Criar notificação de aprovação
        await tx.notification.create({
          data: {
            type: "JOIN_APPROVED",
            content: `Sua solicitação para entrar na comunidade ${joinRequest.community.name} foi aprovada`,
            targetId: joinRequest.userId,
            targetType: "USER",
            senderId: input.adminUserId,
            entityId: joinRequest.communityId,
            entityType: "COMMUNITY",
          },
        });
      } else {
        // Criar notificação de rejeição
        await tx.notification.create({
          data: {
            type: "JOIN_REJECTED",
            content: `Sua solicitação para entrar na comunidade ${joinRequest.community.name} foi rejeitada`,
            targetId: joinRequest.userId,
            targetType: "USER",
            senderId: input.adminUserId,
            entityId: joinRequest.communityId,
            entityType: "COMMUNITY",
          },
        });
      }

      return updatedRequest;
    });

    return {
      message: input.approve
        ? "Solicitação aprovada. Usuário adicionado à comunidade"
        : "Solicitação rejeitada",
      joinRequest: {
        id: result.id,
        userId: result.userId,
        communityId: result.communityId,
        status: result.status,
        updatedAt: result.updatedAt,
      },
      membership: membership
        ? {
            userId: membership.userId,
            communityId: membership.communityId,
            role: membership.role,
            joinedAt: membership.joinedAt,
          }
        : undefined,
    };
  }
}
