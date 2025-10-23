import {
  Inject,
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { USER_PROFILE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { AuthService } from "../../../auth/application/services/auth.service";

export interface ChangePasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordOutput {
  message: string;
  userId: string;
  success: boolean;
}

@Injectable()
export class ChangePasswordUseCase
  implements UseCase<ChangePasswordInput, ChangePasswordOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository,
    private readonly authService: AuthService
  ) {}

  async execute(input: ChangePasswordInput): Promise<ChangePasswordOutput> {
    // Validar se usuário existe
    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundException("Usuário não encontrado");
    }

    // Validações de senha
    if (!input.currentPassword || input.currentPassword.length < 6) {
      throw new UnauthorizedException(
        "Senha atual é obrigatória e deve ter pelo menos 6 caracteres"
      );
    }

    if (!input.newPassword || input.newPassword.length < 6) {
      throw new UnauthorizedException(
        "Nova senha deve ter pelo menos 6 caracteres"
      );
    }

    if (input.currentPassword === input.newPassword) {
      throw new UnauthorizedException(
        "Nova senha deve ser diferente da senha atual"
      );
    }

    // Validar senha atual usando AuthService
    const isCurrentPasswordValid = await this.authService.validateUserPassword(
      input.userId,
      input.currentPassword
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException("Senha atual incorreta");
    }

    // Atualizar senha usando AuthService
    await this.authService.updatePassword(input.userId, input.newPassword);

    return {
      message: "Senha alterada com sucesso",
      userId: input.userId,
      success: true,
    };
  }
}
