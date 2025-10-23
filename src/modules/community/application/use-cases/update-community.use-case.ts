import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { Community } from "../../domain/entities/community.entity";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface UpdateCommunityInput {
  communityId: string;
  userId: string;
  name?: string;
  description?: string;
  category?: string;
  isPublic?: boolean;
}

export interface UpdateCommunityOutput {
  message: string;
  community: {
    id: string;
    name: string;
    description?: string;
    category: string;
    isPublic: boolean;
    updatedAt: Date;
  };
}

@Injectable()
export class UpdateCommunityUseCase
  implements UseCase<UpdateCommunityInput, UpdateCommunityOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: UpdateCommunityInput): Promise<UpdateCommunityOutput> {
    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se o usuário tem permissão para editar
    const membership = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    const isCreator = community.createdByUserId === input.userId;
    const isAdmin =
      membership?.role === "ADMIN" || membership?.role === "CO_ADMIN";

    if (!isCreator && !isAdmin) {
      throw new ForbiddenException(
        "Você não tem permissão para editar esta comunidade"
      );
    }

    // Verificar se o nome já existe (se estiver sendo alterado)
    if (input.name && input.name !== community.name) {
      const existingCommunity = await this.communityRepository.existsByName(
        input.name
      );
      if (existingCommunity) {
        throw new ForbiddenException("Já existe uma comunidade com este nome");
      }
    }

    // Atualizar a comunidade no banco
    const updatedCommunity = await this.prisma.community.update({
      where: { id: input.communityId },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.description !== undefined && {
          description: input.description,
        }),
        ...(input.category && { category: input.category }),
        ...(input.isPublic !== undefined && { isPublic: input.isPublic }),
        updatedAt: new Date(),
      },
    });

    return {
      message: "Comunidade atualizada com sucesso",
      community: {
        id: updatedCommunity.id,
        name: updatedCommunity.name,
        description: updatedCommunity.description,
        category: updatedCommunity.category,
        isPublic: updatedCommunity.isPublic,
        updatedAt: updatedCommunity.updatedAt,
      },
    };
  }
}
