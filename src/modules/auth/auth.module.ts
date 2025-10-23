import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { ConfigModule, ConfigService } from "@nestjs/config";

// Application Layer
import { LoginUseCase } from "./application/use-cases/login.use-case";
import { RegisterUseCase } from "./application/use-cases/register.use-case";
import { VerifyEmailUseCase } from "./application/use-cases/verify-email.use-case";
import { LogoutUseCase } from "./application/use-cases/logout.use-case";
import { RefreshTokenUseCase } from "./application/use-cases/refresh-token.use-case";
import { EmailService } from "./application/services/email.service";
import { AuthService } from "./application/services/auth.service";
import { ForgotPasswordUseCase } from "./application/use-cases/forgot-password.use-case";
import { VerifyResetCodeUseCase } from "./application/use-cases/verify-reset-code.use-case";
import { ResetPasswordUseCase } from "./application/use-cases/reset-password.use-case";
import { LogoutAllUseCase } from "./application/use-cases/logout-all.use-case";

// Infrastructure Layer
import { PrismaUserRepository } from "./infrastructure/repositories/prisma-user.repository";
import { PrismaTokenRepository } from "./infrastructure/repositories/prisma-token.repository";
import { NodemailerEmailService } from "./infrastructure/services/nodemailer-email.service";

// Presentation Layer
import { AuthController } from "./presentation/controllers/auth.controller";
import { JwtStrategy } from "./presentation/estrategies/jwt.strategy";
import { LocalStrategy } from "./presentation/estrategies/local.strategy";

// Domain Interfaces and Tokens
import { UserRepository } from "./domain/repositories/user.repository";
import { TokenRepository } from "./domain/repositories/token.repository";
import {
  USER_REPOSITORY_TOKEN,
  TOKEN_REPOSITORY_TOKEN,
  EMAIL_SERVICE_TOKEN,
} from "./domain/repositories/tokens";

// Shared
import { PrismaModule } from "../../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>("JWT_SECRET"),
        signOptions: { expiresIn: "7d" },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    // Use Cases
    LoginUseCase,
    RegisterUseCase,
    VerifyEmailUseCase,
    LogoutUseCase,
    RefreshTokenUseCase,
    ForgotPasswordUseCase,
    VerifyResetCodeUseCase,
    ResetPasswordUseCase,
    LogoutAllUseCase,

    // Services
    AuthService,
    {
      provide: EMAIL_SERVICE_TOKEN,
      useClass: NodemailerEmailService,
    },

    // Repositories
    {
      provide: USER_REPOSITORY_TOKEN,
      useClass: PrismaUserRepository,
    },
    {
      provide: TOKEN_REPOSITORY_TOKEN,
      useClass: PrismaTokenRepository,
    },

    // Strategies
    JwtStrategy,
    LocalStrategy,
  ],
  exports: [
    // Services that other modules might need
    AuthService,
    USER_REPOSITORY_TOKEN,
    TOKEN_REPOSITORY_TOKEN,
    EMAIL_SERVICE_TOKEN,

    // Use Cases that other modules might need
    LoginUseCase,
    RegisterUseCase,
  ],
})
export class AuthModule {}
