import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserRepository } from "../../domain/repositories/user.repository";
import { User } from "../../domain/entities/user.entity";
import { ConflictError } from "../../../../shared/domain/errors/domain.error";
import { EmailService } from "../services/email.service";
import {
  USER_REPOSITORY_TOKEN,
  EMAIL_SERVICE_TOKEN,
} from "../../domain/repositories/tokens";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterOutput {
  id: string;
  name: string;
  email: string;
  message: string;
}

@Injectable()
export class RegisterUseCase implements UseCase<RegisterInput, RegisterOutput> {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository,
    @Inject(EMAIL_SERVICE_TOKEN)
    private readonly emailService: EmailService
  ) {}

  async execute(input: RegisterInput): Promise<RegisterOutput> {
    try {

    // Verificar se o email já existe
    const existingUser = await this.userRepository.findByEmail(input.email);
    if (existingUser) {
      throw new ConflictError("Este email já está em uso");
    }

    // Validação extra: senha e confirmação
    if (input.password !== input.confirmPassword) {
      throw new ConflictError("As senhas não coincidem");
    }

    // Criar novo usuário
    const user = await User.create(
      input.name,
      input.email,
      input.password,
      undefined
    );

    // Marcar usuário como verificado automaticamente
    user.confirmEmail();

    // Salvar usuário
    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      name: savedUser.name,
      email: savedUser.email.toString(),
      message:
        "Usuário criado com sucesso. Email já está verificado automaticamente.",
    }
    } catch(e){
      console.log('Erro no registro:', e)
      throw e; // Re-lançar o erro para que o usuário veja a mensagem correta
    }
  }

  private generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
}
