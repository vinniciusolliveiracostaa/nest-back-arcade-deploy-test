import {
  Body,
  Controller,
  Post,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
  Headers,
  UnauthorizedException,
} from "@nestjs/common";
import { LoginUseCase } from "../../application/use-cases/login.use-case";
import { RegisterUseCase } from "../../application/use-cases/register.use-case";
import { VerifyEmailUseCase } from "../../application/use-cases/verify-email.use-case";
import { LogoutUseCase } from "../../application/use-cases/logout.use-case";
import { RefreshTokenUseCase } from "../../application/use-cases/refresh-token.use-case";
import { ForgotPasswordUseCase } from "../../application/use-cases/forgot-password.use-case";
import { VerifyResetCodeUseCase } from "../../application/use-cases/verify-reset-code.use-case";
import { ResetPasswordUseCase } from "../../application/use-cases/reset-password.use-case";
import { LogoutAllUseCase } from "../../application/use-cases/logout-all.use-case";
import { LoginDto } from "../dtos/login.dto";
import { RegisterDto } from "../dtos/register.dto";
import { VerifyEmailDto } from "../dtos/verify-email.dto";
import { RefreshTokenDto } from "../dtos/refresh-token.dto";
import { ForgotPasswordDto } from "../dtos/forgot-password.dto";
import { VerifyResetCodeDto } from "../dtos/verify-reset-code.dto";
import { ResetPasswordDto } from "../dtos/reset-password.dto";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { LocalAuthGuard } from "../guards/local-auth.guard";
import { IsPublic } from "../decorators/is-public.decorator";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly registerUseCase: RegisterUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly forgotPasswordUseCase: ForgotPasswordUseCase,
    private readonly verifyResetCodeUseCase: VerifyResetCodeUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly logoutAllUseCase: LogoutAllUseCase
  ) {}

  private validateUser(req: any): string {
    const userId = req.user?.id;
    if (!userId) {
      throw new UnauthorizedException("User not authenticated");
    }
    return userId;
  }

  @IsPublic()
  @UseGuards(LocalAuthGuard)
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.loginUseCase.execute({
      email: loginDto.email,
      password: loginDto.password,
    });
  }

  @IsPublic()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto) {
    return this.registerUseCase.execute({
      email: registerDto.email,
      password: registerDto.password,
      name: registerDto.name,
      confirmPassword: registerDto.confirmPassword,
    });
  }

  @IsPublic()
  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() verifyEmailDto: VerifyEmailDto) {
    return this.verifyEmailUseCase.execute({
      email: verifyEmailDto.email,
      verificationCode: verifyEmailDto.verificationCode,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @Request() req: any,
    @Headers("authorization") authHeader: string,
    @Body() body?: { refresh_token?: string }
  ) {
    const token = authHeader?.replace("Bearer ", "");

    return this.logoutUseCase.execute({
      accessToken: token,
      refreshToken: body?.refresh_token,
      userId: req.user.id,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout-all")
  @HttpCode(HttpStatus.OK)
  async logoutAll(@Request() req: any) {
    const userId = this.validateUser(req);
    return this.logoutAllUseCase.execute({ userId });
  }

  @IsPublic()
  @Post("refresh-token")
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.refreshTokenUseCase.execute({
      refreshToken: refreshTokenDto.refresh_token,
    });
  }

  @IsPublic()
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.forgotPasswordUseCase.execute({
      email: forgotPasswordDto.email,
    });
  }

  @IsPublic()
  @Post("verify-reset-code")
  @HttpCode(HttpStatus.OK)
  async verifyResetCode(@Body() verifyResetCodeDto: VerifyResetCodeDto) {
    return this.verifyResetCodeUseCase.execute({
      email: verifyResetCodeDto.email,
      code: verifyResetCodeDto.code,
    });
  }

  @IsPublic()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.resetPasswordUseCase.execute({
      email: resetPasswordDto.email,
      code: resetPasswordDto.code,
      newPassword: resetPasswordDto.newPassword,
    });
  }
}
