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

export interface UploadProfileImageInput {
  userId: string;
  file: Express.Multer.File;
}

export interface UploadProfileImageOutput {
  profileImage: string;
  message: string;
}

@Injectable()
export class UploadProfileImageUseCase
  implements UseCase<UploadProfileImageInput, UploadProfileImageOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository,
    @Inject(IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly imageUploadService: ImageUploadService
  ) {}

  async execute(
    input: UploadProfileImageInput
  ): Promise<UploadProfileImageOutput> {
    if (!input.file) {
      throw new ValidationError("Arquivo de imagem é obrigatório");
    }

    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundError("Usuário não encontrado");
    }

    // Deletar imagem anterior se existir
    if (userProfile.hasProfileImage()) {
      await this.imageUploadService.deleteImage(
        userProfile.profileImage!.toString()
      );
    }

    // Upload da nova imagem
    const uploadResult = await this.imageUploadService.uploadProfileImage(
      input.file
    );

    // Atualizar o perfil
    userProfile.updateProfileImage(uploadResult.secure_url);
    await this.userProfileRepository.update(userProfile);

    return {
      profileImage: uploadResult.secure_url,
      message: "Imagem de perfil atualizada com sucesso",
    };
  }
}
