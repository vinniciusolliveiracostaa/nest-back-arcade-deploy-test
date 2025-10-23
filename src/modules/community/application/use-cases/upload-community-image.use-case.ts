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

export interface UploadCommunityImageInput {
  userId: string;
  communityId: string;
  file: Express.Multer.File;
}

export interface UploadCommunityImageOutput {
  message: string;
  community: {
    id: string;
    name: string;
    imageUrl: string;
  };
}

@Injectable()
export class UploadCommunityImageUseCase
  implements UseCase<UploadCommunityImageInput, UploadCommunityImageOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService,
    private readonly hybridUploadService: HybridUploadService
    // private readonly localUploadService: LocalUploadService
  ) {}

  async execute(
    input: UploadCommunityImageInput
  ): Promise<UploadCommunityImageOutput> {
    // Validar arquivo
    if (!input.file) {
      throw new BadRequestException("Nenhum arquivo foi enviado");
    }

    // Validar tipo de arquivo
    const allowedMimeTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
    ];
    if (!allowedMimeTypes.includes(input.file.mimetype)) {
      throw new BadRequestException(
        "Tipo de arquivo não suportado. Use JPG, PNG ou GIF"
      );
    }

    // Validar tamanho (5MB máximo)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (input.file.size > maxSize) {
      throw new BadRequestException(
        "Arquivo muito grande. Máximo permitido: 5MB"
      );
    }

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
        "Apenas administradores e moderadores podem alterar a imagem da comunidade"
      );
    }

    try {
      // Fazer upload da nova imagem
      const uploadResult = await this.hybridUploadService.uploadCommunityImage(input.file);
      // const uploadResult = await this.localUploadService.uploadImage(
      //   input.file,
      //   "communities"
      // );

      // Se existe uma imagem anterior, deletar
      if (community.imageUrl) {
        try {
          await this.hybridUploadService.deleteImage(community.imageUrl);
          // await this.localUploadService.deleteImage(community.imageUrl);
        } catch (error) {
          // Log do erro mas não falhar o upload da nova imagem
          console.warn(`Falha ao deletar imagem anterior: ${error.message}`);
        }
      }

      // Atualizar a comunidade com a nova URL da imagem
      const updatedCommunity = await this.prisma.community.update({
        where: { id: input.communityId },
        data: { imageUrl: uploadResult.secure_url },
      });

      return {
        message: "Imagem da comunidade atualizada com sucesso",
        community: {
          id: updatedCommunity.id,
          name: updatedCommunity.name,
          imageUrl: updatedCommunity.imageUrl!,
        },
      };
    } catch (error) {
      throw new BadRequestException(
        `Falha no upload da imagem: ${error.message}`
      );
    }
  }
}
