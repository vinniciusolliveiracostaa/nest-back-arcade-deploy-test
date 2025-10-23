import { Test, TestingModule } from "@nestjs/testing";
import { AuthController } from "../auth.controller";
import { LoginUseCase } from "../../../application/use-cases/login.use-case";
import { RegisterUseCase } from "../../../application/use-cases/register.use-case";
import { VerifyEmailUseCase } from "../../../application/use-cases/verify-email.use-case";
import { LogoutUseCase } from "../../../application/use-cases/logout.use-case";
import { RefreshTokenUseCase } from "../../../application/use-cases/refresh-token.use-case";
import { ForgotPasswordUseCase } from "../../../application/use-cases/forgot-password.use-case";
import { VerifyResetCodeUseCase } from "../../../application/use-cases/verify-reset-code.use-case";
import { ResetPasswordUseCase } from "../../../application/use-cases/reset-password.use-case";
import { LogoutAllUseCase } from "../../../application/use-cases/logout-all.use-case";
import { UnauthorizedException } from "@nestjs/common";

describe("AuthController", () => {
  let controller: AuthController;
  let loginUseCase: jest.Mocked<LoginUseCase>;
  let registerUseCase: jest.Mocked<RegisterUseCase>;
  let verifyEmailUseCase: jest.Mocked<VerifyEmailUseCase>;
  let logoutUseCase: jest.Mocked<LogoutUseCase>;
  let refreshTokenUseCase: jest.Mocked<RefreshTokenUseCase>;
  let forgotPasswordUseCase: jest.Mocked<ForgotPasswordUseCase>;
  let verifyResetCodeUseCase: jest.Mocked<VerifyResetCodeUseCase>;
  let resetPasswordUseCase: jest.Mocked<ResetPasswordUseCase>;
  let logoutAllUseCase: jest.Mocked<LogoutAllUseCase>;

  beforeEach(async () => {
    const mockLoginUseCase = {
      execute: jest.fn(),
    };

    const mockRegisterUseCase = {
      execute: jest.fn(),
    };

    const mockVerifyEmailUseCase = {
      execute: jest.fn(),
    };

    const mockLogoutUseCase = {
      execute: jest.fn(),
    };

    const mockRefreshTokenUseCase = {
      execute: jest.fn(),
    };

    const mockForgotPasswordUseCase = {
      execute: jest.fn(),
    };

    const mockVerifyResetCodeUseCase = {
      execute: jest.fn(),
    };

    const mockResetPasswordUseCase = {
      execute: jest.fn(),
    };

    const mockLogoutAllUseCase = {
      execute: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: LoginUseCase, useValue: mockLoginUseCase },
        { provide: RegisterUseCase, useValue: mockRegisterUseCase },
        { provide: VerifyEmailUseCase, useValue: mockVerifyEmailUseCase },
        { provide: LogoutUseCase, useValue: mockLogoutUseCase },
        { provide: RefreshTokenUseCase, useValue: mockRefreshTokenUseCase },
        { provide: ForgotPasswordUseCase, useValue: mockForgotPasswordUseCase },
        {
          provide: VerifyResetCodeUseCase,
          useValue: mockVerifyResetCodeUseCase,
        },
        { provide: ResetPasswordUseCase, useValue: mockResetPasswordUseCase },
        { provide: LogoutAllUseCase, useValue: mockLogoutAllUseCase },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    loginUseCase = module.get(LoginUseCase);
    registerUseCase = module.get(RegisterUseCase);
    verifyEmailUseCase = module.get(VerifyEmailUseCase);
    logoutUseCase = module.get(LogoutUseCase);
    refreshTokenUseCase = module.get(RefreshTokenUseCase);
    forgotPasswordUseCase = module.get(ForgotPasswordUseCase);
    verifyResetCodeUseCase = module.get(VerifyResetCodeUseCase);
    resetPasswordUseCase = module.get(ResetPasswordUseCase);
    logoutAllUseCase = module.get(LogoutAllUseCase);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("login", () => {
    it("should login successfully", async () => {
      const loginDto = {
        email: "john@example.com",
        password: "password123",
      };

      const expectedResult = {
        access_token: "access-token",
        refresh_token: "refresh-token",
        user: {
          id: "user-1",
          name: "John Doe",
          email: "john@example.com",
          isEmailConfirmed: true,
        },
      };

      loginUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResult);
      expect(loginUseCase.execute).toHaveBeenCalledWith({
        email: "john@example.com",
        password: "password123",
      });
    });
  });

  describe("register", () => {
    it("should register successfully", async () => {
      const registerDto = {
        name: "John Doe",
        email: "john@example.com",
        password: "password123",
        confirmPassword: "password123",
      };

      const expectedResult = {
        id: "user-1",
        name: "John Doe",
        email: "john@example.com",
        message: "Usuário criado com sucesso.",
      };

      registerUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.register(registerDto);

      expect(result).toEqual(expectedResult);
      expect(registerUseCase.execute).toHaveBeenCalledWith({
        name: "John Doe",
        email: "john@example.com",
        password: "password123",
        confirmPassword: "password123",
      });
    });
  });

  describe("verifyEmail", () => {
    it("should verify email successfully", async () => {
      const verifyEmailDto = {
        email: "john@example.com",
        verificationCode: "123456",
      };

      const expectedResult = {
        success: true,
        message: "Email verificado com sucesso.",
      };

      verifyEmailUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.verifyEmail(verifyEmailDto);

      expect(result).toEqual(expectedResult);
      expect(verifyEmailUseCase.execute).toHaveBeenCalledWith({
        email: "john@example.com",
        verificationCode: "123456",
      });
    });
  });

  describe("logout", () => {
    it("should logout successfully", async () => {
      const req = { user: { id: "user-1" } };
      const authHeader = "Bearer access-token";
      const body = { refresh_token: "refresh-token" };

      const expectedResult = {
        success: true,
        message: "Logout realizado com sucesso.",
      };

      logoutUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.logout(req, authHeader, body);

      expect(result).toEqual(expectedResult);
      expect(logoutUseCase.execute).toHaveBeenCalledWith({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        userId: "user-1",
      });
    });
  });

  describe("logoutAll", () => {
    it("should logout from all devices successfully", async () => {
      const req = { user: { id: "user-1" } };

      const expectedResult = {
        invalidatedTokens: 5,
        message: "Logout de todos os dispositivos realizado com sucesso.",
      };

      logoutAllUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.logoutAll(req);

      expect(result).toEqual(expectedResult);
      expect(logoutAllUseCase.execute).toHaveBeenCalledWith({
        userId: "user-1",
      });
    });

    it("should throw UnauthorizedException if user not authenticated", async () => {
      const req = { user: null };

      await expect(controller.logoutAll(req)).rejects.toThrow(
        UnauthorizedException
      );
      expect(logoutAllUseCase.execute).not.toHaveBeenCalled();
    });
  });

  describe("refreshToken", () => {
    it("should refresh token successfully", async () => {
      const refreshTokenDto = {
        refresh_token: "refresh-token",
      };

      const expectedResult = {
        access_token: "new-access-token",
        refresh_token: "new-refresh-token",
      };

      refreshTokenUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.refreshToken(refreshTokenDto);

      expect(result).toEqual(expectedResult);
      expect(refreshTokenUseCase.execute).toHaveBeenCalledWith({
        refreshToken: "refresh-token",
      });
    });
  });

  describe("forgotPassword", () => {
    it("should send reset code successfully", async () => {
      const forgotPasswordDto = {
        email: "john@example.com",
      };

      const expectedResult = {
        email: "john@example.com",
        message: "Código de redefinição enviado para o email.",
      };

      forgotPasswordUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.forgotPassword(forgotPasswordDto);

      expect(result).toEqual(expectedResult);
      expect(forgotPasswordUseCase.execute).toHaveBeenCalledWith({
        email: "john@example.com",
      });
    });
  });

  describe("verifyResetCode", () => {
    it("should verify reset code successfully", async () => {
      const verifyResetCodeDto = {
        email: "john@example.com",
        code: "123456",
      };

      const expectedResult = {
        isValid: true,
        email: "john@example.com",
        message: "Código verificado com sucesso.",
      };

      verifyResetCodeUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.verifyResetCode(verifyResetCodeDto);

      expect(result).toEqual(expectedResult);
      expect(verifyResetCodeUseCase.execute).toHaveBeenCalledWith({
        email: "john@example.com",
        code: "123456",
      });
    });
  });

  describe("resetPassword", () => {
    it("should reset password successfully", async () => {
      const resetPasswordDto = {
        email: "john@example.com",
        code: "123456",
        newPassword: "newpassword123",
      };

      const expectedResult = {
        email: "john@example.com",
        message: "Senha redefinida com sucesso.",
      };

      resetPasswordUseCase.execute.mockResolvedValue(expectedResult);

      const result = await controller.resetPassword(resetPasswordDto);

      expect(result).toEqual(expectedResult);
      expect(resetPasswordUseCase.execute).toHaveBeenCalledWith({
        email: "john@example.com",
        code: "123456",
        newPassword: "newpassword123",
      });
    });
  });
});
