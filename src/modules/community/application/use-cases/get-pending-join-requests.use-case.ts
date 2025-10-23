import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface GetPendingJoinRequestsInput {
  userId: string;
  communityId: string;
  page?: number;
  pageSize?: number;
}

export interface GetPendingJoinRequestsOutput {
  message: string;
  requests: Array<{
    id: string;
    userId: string;
    userName: string;
    userEmail: string;
    userProfileImage?: string;
    message?: string;
    createdAt: Date;
  }>;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

@Injectable()
export class GetPendingJoinRequestsUseCase
  implements UseCase<GetPendingJoinRequestsInput, GetPendingJoinRequestsOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(
    input: GetPendingJoinRequestsInput
  ): Promise<GetPendingJoinRequestsOutput> {
    // Valores padrão para paginação
    const page = input.page || 1;
    const pageSize = Math.min(input.pageSize || 20, 50); // Máximo 50 por página
    const skip = (page - 1) * pageSize;

    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se o usuário tem permissão (deve ser admin ou moderator)
    const userMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    if (!userMember || !["ADMIN", "MODERATOR"].includes(userMember.role)) {
      throw new ForbiddenException(
        "Apenas administradores e moderadores podem visualizar solicitações de entrada"
      );
    }

    // Buscar total de solicitações pendentes
    const total = await this.prisma.communityJoinRequest.count({
      where: {
        communityId: input.communityId,
        status: "PENDING",
      },
    });

    // Buscar solicitações pendentes com dados do usuário
    const joinRequests = await this.prisma.communityJoinRequest.findMany({
      where: {
        communityId: input.communityId,
        status: "PENDING",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc", // Mais recentes primeiro
      },
      skip,
      take: pageSize,
    });

    // Calcular dados de paginação
    const totalPages = Math.ceil(total / pageSize);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    return {
      message: `${total} solicitação(ões) pendente(s) encontrada(s)`,
      requests: joinRequests.map((request) => ({
        id: request.id,
        userId: request.user.id,
        userName: request.user.name,
        userEmail: request.user.email,
        userProfileImage: request.user.profileImage || undefined,
        message: request.message || undefined,
        createdAt: request.createdAt,
      })),
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext,
        hasPrev,
      },
    };
  }
}
