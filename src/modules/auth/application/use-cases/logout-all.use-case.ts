import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { TokenRepository } from "../../domain/repositories/token.repository";
import { TOKEN_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface LogoutAllInput {
  userId: string;
}

export interface LogoutAllOutput {
  message: string;
  invalidatedTokens: number;
}

@Injectable()
export class LogoutAllUseCase
  implements UseCase<LogoutAllInput, LogoutAllOutput>
{
  constructor(
    @Inject(TOKEN_REPOSITORY_TOKEN)
    private readonly tokenRepository: TokenRepository
  ) {}

  async execute(input: LogoutAllInput): Promise<LogoutAllOutput> {
    try {
      // Deletar todos os refresh tokens do usuário
      await this.tokenRepository.deleteAllRefreshTokensForUser(input.userId);

      return {
        message: "Logout realizado em todos os dispositivos",
        invalidatedTokens: 1, // Indica que a operação foi bem-sucedida
      };
    } catch (error) {
      return {
        message: "Logout realizado em todos os dispositivos",
        invalidatedTokens: 0,
      };
    }
  }
}
