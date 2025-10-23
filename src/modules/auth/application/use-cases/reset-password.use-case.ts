import {
  Inject,
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserRepository } from "../../domain/repositories/user.repository";
import { USER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { Password } from "../../domain/value-objects/password.vo";

export interface ResetPasswordInput {
  email: string;
  code: string;
  newPassword: string;
}

export interface ResetPasswordOutput {
  message: string;
  email: string;
}

@Injectable()
export class ResetPasswordUseCase
  implements UseCase<ResetPasswordInput, ResetPasswordOutput>
{
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository
  ) {}

  async execute(input: ResetPasswordInput): Promise<ResetPasswordOutput> {
    const user = await this.userRepository.findByEmail(input.email);

    if (!user) {
      throw new NotFoundException("Usuário não encontrado");
    }

    // Verificar se há código ativo usando getters
    if (!user.resetPasswordCode || !user.resetPasswordExpires) {
      throw new BadRequestException("Nenhum código de recuperação ativo");
    }

    // Verificar se o código expirou
    if (new Date() > user.resetPasswordExpires) {
      throw new BadRequestException("Código de recuperação expirado");
    }

    // Verificar se o código está correto
    if (user.resetPasswordCode !== input.code) {
      throw new BadRequestException("Código de recuperação inválido");
    }

    // Validar nova senha
    if (!input.newPassword || input.newPassword.length < 6) {
      throw new BadRequestException(
        "Nova senha deve ter pelo menos 6 caracteres"
      );
    }

    // Validações adicionais de senha
    if (input.newPassword.length > 100) {
      throw new BadRequestException("Senha muito longa");
    }

    // Criar nova senha hash
    const newPassword = await Password.create(input.newPassword);

    // Atualizar a senha do usuário
    user.updatePassword(newPassword);

    // Limpar o código de reset
    user.clearResetPasswordCode();

    // Salvar as alterações
    await this.userRepository.update(user);

    return {
      message: "Senha redefinida com sucesso",
      email: input.email,
    };
  }
}
