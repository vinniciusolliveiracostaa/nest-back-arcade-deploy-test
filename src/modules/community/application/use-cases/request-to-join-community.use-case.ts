import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface RequestToJoinCommunityInput {
  userId: string;
  communityId: string;
  message?: string;
}

export interface RequestToJoinCommunityOutput {
  message: string;
  joinRequest: {
    id: string;
    userId: string;
    communityId: string;
    status: string;
    createdAt: Date;
  };
}

@Injectable()
export class RequestToJoinCommunityUseCase
  implements UseCase<RequestToJoinCommunityInput, RequestToJoinCommunityOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(
    input: RequestToJoinCommunityInput
  ): Promise<RequestToJoinCommunityOutput> {
    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se a comunidade é privada
    if (community.isPublic) {
      throw new BadRequestException(
        "Esta comunidade é pública. Você pode entrar diretamente"
      );
    }

    // Verificar se o usuário já é membro
    const existingMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    if (existingMember) {
      throw new ConflictException("Você já é membro desta comunidade");
    }

    // Verificar se já existe uma solicitação pendente
    const existingRequest = await this.prisma.communityJoinRequest.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    if (existingRequest) {
      if (existingRequest.status === "PENDING") {
        throw new ConflictException(
          "Você já tem uma solicitação pendente para esta comunidade"
        );
      } else if (existingRequest.status === "REJECTED") {
        // Permitir nova solicitação se a anterior foi rejeitada
        await this.prisma.communityJoinRequest.delete({
          where: { id: existingRequest.id },
        });
      } else {
        throw new ConflictException("Sua solicitação já foi aprovada");
      }
    }

    // Criar a solicitação de entrada
    const joinRequest = await this.prisma.communityJoinRequest.create({
      data: {
        userId: input.userId,
        communityId: input.communityId,
        message: input.message,
        status: "PENDING",
      },
    });

    // ✅ Notificação para administradores implementada
    // Buscar administradores da comunidade
    const admins = await this.prisma.communityMember.findMany({
      where: {
        communityId: input.communityId,
        role: "ADMIN",
      },
      select: {
        userId: true,
      },
    });

    // Criar notificações para cada admin
    for (const admin of admins) {
      await this.prisma.notification.create({
        data: {
          type: "JOIN_REQUEST",
          content: `Nova solicitação de entrada na comunidade ${community.name}`,
          targetId: admin.userId,
          targetType: "USER",
          senderId: input.userId,
          entityId: joinRequest.id,
          entityType: "JOIN_REQUEST",
        },
      });
    }

    return {
      message: "Solicitação de entrada enviada com sucesso",
      joinRequest: {
        id: joinRequest.id,
        userId: joinRequest.userId,
        communityId: joinRequest.communityId,
        status: joinRequest.status,
        createdAt: joinRequest.createdAt,
      },
    };
  }
}
