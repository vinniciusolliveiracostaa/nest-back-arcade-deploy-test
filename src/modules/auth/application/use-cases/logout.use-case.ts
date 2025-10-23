import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { TokenRepository } from "../../domain/repositories/token.repository";
import { TOKEN_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { JwtService } from "@nestjs/jwt";

export interface LogoutInput {
  accessToken: string;
  refreshToken?: string;
  userId: string;
}

export interface LogoutOutput {
  success: boolean;
  message: string;
}

@Injectable()
export class LogoutUseCase implements UseCase<LogoutInput, LogoutOutput> {
  constructor(
    @Inject(TOKEN_REPOSITORY_TOKEN)
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JwtService
  ) {}

  async execute(input: LogoutInput): Promise<LogoutOutput> {
    try {
      // Decodificar token para pegar a data de expiração
      const decoded = this.jwtService.decode(input.accessToken) as any;
      const expiresAt = new Date(decoded.exp * 1000);

      // Adicionar access token à blacklist
      await this.tokenRepository.saveBlacklistedToken(
        input.accessToken,
        expiresAt,
        input.userId
      );

      // Remover refresh token se fornecido
      if (input.refreshToken) {
        await this.tokenRepository.deleteRefreshToken(input.refreshToken);
      }

      return {
        success: true,
        message: "Logout realizado com sucesso",
      };
    } catch (error) {
      return {
        success: true,
        message: "Logout realizado com sucesso",
      };
    }
  }
}
