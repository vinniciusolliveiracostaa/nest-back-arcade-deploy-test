import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { ImageUploadService } from "../../domain/services/image-upload.service";
import {
  USER_PROFILE_REPOSITORY_TOKEN,
  IMAGE_UPLOAD_SERVICE_TOKEN,
} from "../../domain/repositories/tokens";
import { NotFoundError } from "../../../../shared/domain/errors/domain.error";

export interface RemoveProfileImageInput {
  userId: string;
}

export interface RemoveProfileImageOutput {
  message: string;
}

@Injectable()
export class RemoveProfileImageUseCase
  implements UseCase<RemoveProfileImageInput, RemoveProfileImageOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository,
    @Inject(IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly imageUploadService: ImageUploadService
  ) {}

  async execute(
    input: RemoveProfileImageInput
  ): Promise<RemoveProfileImageOutput> {
    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundError("Usuário não encontrado");
    }

    // Deletar imagem se existir
    if (userProfile.hasProfileImage()) {
      await this.imageUploadService.deleteImage(
        userProfile.profileImage!.toString()
      );
      userProfile.removeProfileImage();
      await this.userProfileRepository.update(userProfile);
    }

    return {
      message: "Imagem de perfil removida com sucesso",
    };
  }
}
