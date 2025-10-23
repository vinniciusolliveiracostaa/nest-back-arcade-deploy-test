import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { CloudinarysModule } from "../cloudinarys/cloudinarys.module";
import { AuthModule } from "../auth/auth.module";

// Use Cases
import { GetUserProfileUseCase } from "./application/use-cases/get-user-profile.use-case";
import { GetAllUsersUseCase } from "./application/use-cases/get-all-users.use-case";
import { UpdateProfileUseCase } from "./application/use-cases/update-profile.use-case";
import { UploadProfileImageUseCase } from "./application/use-cases/upload-profile-image.use-case";
import { UploadBannerImageUseCase } from "./application/use-cases/upload-banner-image.use-case";
import { RemoveProfileImageUseCase } from "./application/use-cases/remove-profile-image.use-case";
import { RemoveBannerImageUseCase } from "./application/use-cases/remove-banner-image.use-case";
import { SearchUsersUseCase } from "./application/use-cases/search-users.use-case";
import { ChangePasswordUseCase } from "./application/use-cases/change-password.use-case";
import { DeleteUserUseCase } from "./application/use-cases/delete-user.use-case";

// Infrastructure
import { PrismaUserProfileRepository } from "./infrastructure/repositories/prisma-user-profile.repository";
import { HybridImageUploadService } from "./infrastructure/services/hybrid-image-upload.service";

// Presentation
import { UserController } from "./presentation/controllers/user.controller";

// Domain tokens
import {
  USER_PROFILE_REPOSITORY_TOKEN,
  IMAGE_UPLOAD_SERVICE_TOKEN,
} from "./domain/repositories/tokens";

@Module({
  imports: [PrismaModule, CloudinarysModule, AuthModule],
  controllers: [UserController],
  providers: [
    // Repositories
    {
      provide: USER_PROFILE_REPOSITORY_TOKEN,
      useClass: PrismaUserProfileRepository,
    },
    PrismaUserProfileRepository,
    {
      provide: IMAGE_UPLOAD_SERVICE_TOKEN,
      useClass: HybridImageUploadService,
    },

    // Use Cases
    GetUserProfileUseCase,
    GetAllUsersUseCase,
    UpdateProfileUseCase,
    UploadProfileImageUseCase,
    UploadBannerImageUseCase,
    RemoveProfileImageUseCase,
    RemoveBannerImageUseCase,
    SearchUsersUseCase,
    ChangePasswordUseCase,
    DeleteUserUseCase,
  ],
  exports: [
    // Use Cases que podem ser utilizados por outros módulos
    GetUserProfileUseCase,
    GetAllUsersUseCase,
    UpdateProfileUseCase,

    // Tokens para outros módulos
    USER_PROFILE_REPOSITORY_TOKEN,
    // Exportação direta da classe para injeção concreta
    PrismaUserProfileRepository,
  ],
})
export class UserModule {}
