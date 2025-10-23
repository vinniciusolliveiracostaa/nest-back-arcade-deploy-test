import { Test, TestingModule } from "@nestjs/testing";
import { RegisterUseCase } from "../register.use-case";
import { UserRepository } from "../../../domain/repositories/user.repository";
import { EmailService } from "../../services/email.service";
import { ConflictError } from "../../../../../shared/domain/errors/domain.error";
import { User } from "../../../domain/entities/user.entity";
import { UserRole } from "../../../domain/enums/user-role.enum";
import {
  USER_REPOSITORY_TOKEN,
  EMAIL_SERVICE_TOKEN,
} from "../../../domain/repositories/tokens";

describe("RegisterUseCase", () => {
  let useCase: RegisterUseCase;
  let userRepository: jest.Mocked<UserRepository>;
  let emailService: jest.Mocked<EmailService>;

  beforeEach(async () => {
    const mockUserRepository = {
      findByEmail: jest.fn(),
      save: jest.fn(),
    };

    const mockEmailService = {
      sendVerificationEmail: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RegisterUseCase,
        {
          provide: USER_REPOSITORY_TOKEN,
          useValue: mockUserRepository,
        },
        {
          provide: EMAIL_SERVICE_TOKEN,
          useValue: mockEmailService,
        },
      ],
    }).compile();

    useCase = module.get<RegisterUseCase>(RegisterUseCase);
    userRepository = module.get(USER_REPOSITORY_TOKEN);
    emailService = module.get(EMAIL_SERVICE_TOKEN);
  });

  describe("execute", () => {
    it("should register a new user successfully", async () => {
      const input = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      const mockUser = {
        id: "user-1",
        name: "John Doe",
        email: { toString: () => "john@testuser.com" },
      } as User;

      userRepository.findByEmail.mockResolvedValue(null);
      userRepository.save.mockResolvedValue(mockUser);

      const result = await useCase.execute(input);

      expect(result).toEqual({
        id: "user-1",
        name: "John Doe",
        email: "john@testuser.com",
        message:
          "Usuário criado com sucesso. Email já está verificado automaticamente.",
      });

      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        "john@testuser.com"
      );
      expect(userRepository.save).toHaveBeenCalled();
    });

    it("should throw ConflictError if email already exists", async () => {
      const input = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      const existingUser = User.restore(
        "existing-user",
        "Existing User",
        "john@testuser.com",
        "hashedpassword",
        UserRole.USER,
        true
      );

      userRepository.findByEmail.mockResolvedValue(existingUser);

      await expect(useCase.execute(input)).rejects.toThrow(ConflictError);
      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        "john@testuser.com"
      );
      expect(userRepository.save).not.toHaveBeenCalled();
    });

    it("should throw ConflictError if passwords do not match", async () => {
      const input = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "DifferentPass123!",
      };

      await expect(useCase.execute(input)).rejects.toThrow(ConflictError);
      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        "john@testuser.com"
      );
      expect(userRepository.save).not.toHaveBeenCalled();
    });

    it("should throw error if user creation fails", async () => {
      const input = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      userRepository.findByEmail.mockResolvedValue(null);
      userRepository.save.mockRejectedValue(new Error("Database error"));

      await expect(useCase.execute(input)).rejects.toThrow("Database error");
      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        "john@testuser.com"
      );
      expect(userRepository.save).toHaveBeenCalled();
    });
  });
});
