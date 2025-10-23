import { Injectable, Inject } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { UserRepository } from '../../domain/repositories/user.repository'
import { TokenRepository } from '../../domain/repositories/token.repository'
import {
  USER_REPOSITORY_TOKEN,
  TOKEN_REPOSITORY_TOKEN,
} from '../../domain/repositories/tokens'
import { JwtService } from '@nestjs/jwt'
import { UnauthorizedError } from '../../../../shared/domain/errors/domain.error'
import { randomUUID } from 'crypto'

export interface LoginInput {
  email: string
  password: string
}

export interface LoginOutput {
  access_token: string
  refresh_token: string
  user: {
    id: string
    name: string
    email: string
    isEmailConfirmed: boolean
  }
}

@Injectable()
export class LoginUseCase implements UseCase<LoginInput, LoginOutput> {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository,
    @Inject(TOKEN_REPOSITORY_TOKEN)
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepository.findByEmail(input.email, true)

    if (!user) {
      throw new UnauthorizedError('Credenciais inválidas')
    }

    const isPasswordValid = await user.password.compare(input.password)
    if (!isPasswordValid) {
      throw new UnauthorizedError('Credenciais inválidas')
    }

    // Gerar tokens
    const payload = {
      sub: user.id,
      email: user.email.toString(),
      name: user.name,
    }

    const accessToken = this.jwtService.sign(payload)
    const refreshToken = randomUUID()

    // Salvar refresh token (expira em 7 dias)
    const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await this.tokenRepository.saveRefreshToken(
      user.id,
      refreshToken,
      refreshTokenExpiry,
    )

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email.toString(),
        isEmailConfirmed: user.isEmailConfirmed,
      },
    }
  }
}
