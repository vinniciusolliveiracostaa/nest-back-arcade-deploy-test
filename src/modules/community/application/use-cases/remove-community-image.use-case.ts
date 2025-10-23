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
import { HybridUploadService } from "../../../cloudinarys/infrastructure/services/hybrid-upload.service";
// import { LocalUploadService } from "../../../cloudinarys/infrastructure/services/local-upload.service";

export interface RemoveCommunityImageInput {
  userId: string;
  communityId: string;
}

export interface RemoveCommunityImageOutput {
  message: string;
  community: {
    id: string;
    name: string;
    imageUrl: string | null;
  };
}

@Injectable()
export class RemoveCommunityImageUseCase
  implements UseCase<RemoveCommunityImageInput, RemoveCommunityImageOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService,
    private readonly hybridUploadService: HybridUploadService
    // private readonly localUploadService: LocalUploadService
  ) {}

  async execute(
    input: RemoveCommunityImageInput
  ): Promise<RemoveCommunityImageOutput> {
    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se a comunidade tem uma imagem para remover
    if (!community.imageUrl) {
      throw new BadRequestException(
        "A comunidade não possui uma imagem para remover"
      );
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
        "Apenas administradores e moderadores podem remover a imagem da comunidade"
      );
    }

    try {
      // Deletar a imagem do storage
      await this.hybridUploadService.deleteImage(community.imageUrl);
      // await this.localUploadService.deleteImage(community.imageUrl);
    } catch (error) {
      // Log do erro mas continuar com a remoção da URL do banco
      console.warn(`Falha ao deletar imagem do storage: ${error.message}`);
    }

    // Remover a URL da imagem do banco de dados
    const updatedCommunity = await this.prisma.community.update({
      where: { id: input.communityId },
      data: { imageUrl: null },
    });

    return {
      message: "Imagem da comunidade removida com sucesso",
      community: {
        id: updatedCommunity.id,
        name: updatedCommunity.name,
        imageUrl: updatedCommunity.imageUrl,
      },
    };
  }
}
