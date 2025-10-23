import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserRepository } from "../../domain/repositories/user.repository";
import { EmailService } from "../services/email.service";
import {
  USER_REPOSITORY_TOKEN,
  EMAIL_SERVICE_TOKEN,
} from "../../domain/repositories/tokens";

export interface ForgotPasswordInput {
  email: string;
}

export interface ForgotPasswordOutput {
  message: string;
  email: string;
}

@Injectable()
export class ForgotPasswordUseCase
  implements UseCase<ForgotPasswordInput, ForgotPasswordOutput>
{
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository,
    @Inject(EMAIL_SERVICE_TOKEN)
    private readonly emailService: EmailService
  ) {}

  async execute(input: ForgotPasswordInput): Promise<ForgotPasswordOutput> {
    const user = await this.userRepository.findByEmail(input.email);

    if (user) {
      // Gerar código de verificação de 6 dígitos
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

      // Usar o método correto da entidade (15 minutos por padrão)
      user.setResetPasswordCode(resetCode, 10); // 10 minutos

      await this.userRepository.update(user);

      // Enviar email usando o método correto do EmailService
      try {
        await this.emailService.sendResetPasswordEmail(
          user.email.toString(),
          resetCode
        );
      } catch (error) {
        // Log do erro mas não expor detalhes para o usuário
        throw new Error("Erro interno ao processar solicitação");
      }
    }

    return {
      message: "Se o email existir, um código de recuperação foi enviado",
      email: input.email,
    };
  }
}
