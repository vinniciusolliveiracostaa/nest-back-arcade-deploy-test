import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserRepository } from "../../domain/repositories/user.repository";
import { USER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import {
  NotFoundError,
  ValidationError,
} from "../../../../shared/domain/errors/domain.error";

export interface VerifyEmailInput {
  email: string;
  verificationCode: string;
}

export interface VerifyEmailOutput {
  success: boolean;
  message: string;
}

@Injectable()
export class VerifyEmailUseCase
  implements UseCase<VerifyEmailInput, VerifyEmailOutput>
{
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository
  ) {}

  async execute(input: VerifyEmailInput): Promise<VerifyEmailOutput> {
    const user = await this.userRepository.findByEmail(input.email);

    if (!user) {
      throw new NotFoundError("Usuário não encontrado");
    }

    if (user.isEmailConfirmed) {
      return {
        success: true,
        message: "Email já foi verificado anteriormente",
      };
    }

    if (user.verificationCode !== input.verificationCode) {
      throw new ValidationError("Código de verificação inválido");
    }

    user.confirmEmail();
    await this.userRepository.update(user);

    return {
      success: true,
      message: "Email verificado com sucesso",
    };
  }
}
