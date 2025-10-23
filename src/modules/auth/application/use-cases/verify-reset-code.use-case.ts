import {
  Inject,
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserRepository } from "../../domain/repositories/user.repository";
import { USER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface VerifyResetCodeInput {
  email: string;
  code: string;
}

export interface VerifyResetCodeOutput {
  message: string;
  isValid: boolean;
  email: string;
}

@Injectable()
export class VerifyResetCodeUseCase
  implements UseCase<VerifyResetCodeInput, VerifyResetCodeOutput>
{
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository
  ) {}

  async execute(input: VerifyResetCodeInput): Promise<VerifyResetCodeOutput> {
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

    return {
      message: "Código de recuperação válido",
      isValid: true,
      email: input.email,
    };
  }
}
