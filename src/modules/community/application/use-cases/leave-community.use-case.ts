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

export interface LeaveCommunityInput {
  userId: string;
  communityId: string;
}

export interface LeaveCommunityOutput {
  message: string;
  userId: string;
  communityId: string;
}

@Injectable()
export class LeaveCommunityUseCase
  implements UseCase<LeaveCommunityInput, LeaveCommunityOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: LeaveCommunityInput): Promise<LeaveCommunityOutput> {
    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se o usuário é membro
    const membership = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException("Você não é membro desta comunidade");
    }

    // Verificar se o usuário não é o criador da comunidade
    if (community.createdByUserId === input.userId) {
      throw new ForbiddenException(
        "O criador da comunidade não pode sair. Transfira a propriedade ou delete a comunidade."
      );
    }

    // Remover o membro da comunidade
    await this.prisma.communityMember.delete({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    return {
      message: "Você saiu da comunidade com sucesso",
      userId: input.userId,
      communityId: input.communityId,
    };
  }
}
