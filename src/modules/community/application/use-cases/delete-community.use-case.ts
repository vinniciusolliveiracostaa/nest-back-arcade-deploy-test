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

export interface DeleteCommunityInput {
  communityId: string;
  userId: string;
}

export interface DeleteCommunityOutput {
  message: string;
  communityId: string;
  deletedAt: Date;
}

@Injectable()
export class DeleteCommunityUseCase
  implements UseCase<DeleteCommunityInput, DeleteCommunityOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: DeleteCommunityInput): Promise<DeleteCommunityOutput> {
    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se o usuário tem permissão para deletar (apenas criador)
    if (community.createdByUserId !== input.userId) {
      throw new ForbiddenException(
        "Apenas o criador da comunidade pode deletá-la"
      );
    }

    // Deletar a comunidade (cascata vai remover membros, posts, etc.)
    await this.prisma.community.delete({
      where: { id: input.communityId },
    });

    return {
      message: "Comunidade deletada com sucesso",
      communityId: input.communityId,
      deletedAt: new Date(),
    };
  }
}
