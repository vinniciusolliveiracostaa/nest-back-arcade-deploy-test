import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { USER_PROFILE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import {
  NotFoundError,
  ConflictError,
} from "../../../../shared/domain/errors/domain.error";

export interface UpdateProfileInput {
  userId: string;
  name?: string;
  email?: string;
  description?: string;
}

export interface UpdateProfileOutput {
  id: string;
  name: string;
  email: string;
  description?: string;
  message: string;
}

@Injectable()
export class UpdateProfileUseCase
  implements UseCase<UpdateProfileInput, UpdateProfileOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository
  ) {}

  async execute(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundError("Usuário não encontrado");
    }

    // Verificar se o email já está em uso por outro usuário
    if (input.email && input.email !== userProfile.email.toString()) {
      const existingUser = await this.userProfileRepository.findByEmail(
        input.email
      );
      if (existingUser && existingUser.id !== input.userId) {
        throw new ConflictError(
          "Este email já está sendo usado por outro usuário"
        );
      }
    }

    // Atualizar os campos fornecidos
    if (input.description !== undefined) {
      userProfile.updateDescription(input.description);
    }

    // Salvar as alterações
    const updatedProfile = await this.userProfileRepository.update(userProfile);

    return {
      id: updatedProfile.id,
      name: updatedProfile.name,
      email: updatedProfile.email.toString(),
      description: updatedProfile.description?.toString(),
      message: "Perfil atualizado com sucesso",
    };
  }
}
