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

export interface DeleteUserInput {
  userId: string;
  currentPassword: string;
  confirmText: string;
}

export interface DeleteUserOutput {
  message: string;
  userId: string;
  success: boolean;
}

@Injectable()
export class DeleteUserUseCase
  implements UseCase<DeleteUserInput, DeleteUserOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository,
    private readonly authService: AuthService
  ) {}

  async execute(input: DeleteUserInput): Promise<DeleteUserOutput> {
    // Validar se usuário existe
    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundException("Usuário não encontrado");
    }

    // Validações de segurança
    if (!input.currentPassword || input.currentPassword.length < 6) {
      throw new UnauthorizedException(
        "Senha é obrigatória para confirmar exclusão"
      );
    }

    if (input.confirmText !== "EXCLUIR CONTA") {
      throw new UnauthorizedException(
        "Digite 'EXCLUIR CONTA' para confirmar a exclusão"
      );
    }

    // Validar senha usando AuthService
    const isPasswordValid = await this.authService.validateUserPassword(
      input.userId,
      input.currentPassword
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException("Senha incorreta");
    }

    // Implementar soft delete usando AuthService
    try {
      await this.authService.deleteUser(input.userId);

      return {
        message: "Conta excluída com sucesso",
        userId: input.userId,
        success: true,
      };
    } catch (error) {
      throw new Error("Erro interno ao excluir conta. Tente novamente.");
    }
  }
}
