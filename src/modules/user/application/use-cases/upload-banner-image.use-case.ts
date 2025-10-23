import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { ImageUploadService } from "../../domain/services/image-upload.service";
import {
  USER_PROFILE_REPOSITORY_TOKEN,
  IMAGE_UPLOAD_SERVICE_TOKEN,
} from "../../domain/repositories/tokens";
import {
  NotFoundError,
  ValidationError,
} from "../../../../shared/domain/errors/domain.error";

export interface UploadBannerImageInput {
  userId: string;
  file: Express.Multer.File;
}

export interface UploadBannerImageOutput {
  bannerImage: string;
  message: string;
}

@Injectable()
export class UploadBannerImageUseCase
  implements UseCase<UploadBannerImageInput, UploadBannerImageOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository,
    @Inject(IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly imageUploadService: ImageUploadService
  ) {}

  async execute(
    input: UploadBannerImageInput
  ): Promise<UploadBannerImageOutput> {
    if (!input.file) {
      throw new ValidationError("Arquivo de imagem é obrigatório");
    }

    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundError("Usuário não encontrado");
    }

    // Deletar imagem anterior se existir
    if (userProfile.hasBannerImage()) {
      await this.imageUploadService.deleteImage(
        userProfile.bannerImage!.toString()
      );
    }

    // Upload da nova imagem
    const uploadResult = await this.imageUploadService.uploadBannerImage(
      input.file
    );

    // Atualizar o perfil
    userProfile.updateBannerImage(uploadResult.secure_url);
    await this.userProfileRepository.update(userProfile);

    return {
      bannerImage: uploadResult.secure_url,
      message: "Imagem de banner atualizada com sucesso",
    };
  }
}
