import { Injectable, Inject } from "@nestjs/common";
import * as crypto from "crypto";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { TokenRepository } from "../../domain/repositories/token.repository";
import { UserRepository } from "../../domain/repositories/user.repository";
import {
  USER_REPOSITORY_TOKEN,
  TOKEN_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";
import { JwtService } from "@nestjs/jwt";
import {
  UnauthorizedError,
  NotFoundError,
} from "../../../../shared/domain/errors/domain.error";

export interface RefreshTokenInput {
  refreshToken: string;
}

export interface RefreshTokenOutput {
  access_token: string;
  refresh_token: string;
}

@Injectable()
export class RefreshTokenUseCase
  implements UseCase<RefreshTokenInput, RefreshTokenOutput>
{
  constructor(
    @Inject(TOKEN_REPOSITORY_TOKEN)
    private readonly tokenRepository: TokenRepository,
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService
  ) {}

  async execute(input: RefreshTokenInput): Promise<RefreshTokenOutput> {
    // Buscar refresh token
    const tokenData = await this.tokenRepository.findRefreshToken(
      input.refreshToken
    );

    if (!tokenData) {
      throw new UnauthorizedError("Refresh token inválido");
    }

    // Verificar se não expirou
    if (tokenData.expiresAt < new Date()) {
      await this.tokenRepository.deleteRefreshToken(input.refreshToken);
      throw new UnauthorizedError("Refresh token expirado");
    }

    // Buscar usuário
    const user = await this.userRepository.findById(tokenData.userId);
    if (!user) {
      throw new NotFoundError("Usuário não encontrado");
    }

    // Gerar novo access token
    const payload = {
      sub: user.id,
      email: user.email.toString(),
      name: user.name,
    };

    const newAccessToken = this.jwtService.sign(payload);

    // Gerar novo refresh token
    const newRefreshToken = crypto.randomUUID();
    const newRefreshTokenExpiry = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    // Remover refresh token antigo
    await this.tokenRepository.deleteRefreshToken(input.refreshToken);

    // Salvar novo refresh token
    await this.tokenRepository.saveRefreshToken(
      user.id,
      newRefreshToken,
      newRefreshTokenExpiry
    );

    return {
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
    };
  }
}
