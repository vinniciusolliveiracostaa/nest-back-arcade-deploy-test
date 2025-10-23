import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../../../app.module";
import { PrismaService } from "../../../prisma/prisma.service";
import { CacheService } from "../../../shared/infrastructure/services/cache.service";

describe("Auth (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CacheService)
      .useValue({
        getChatOverview: jest.fn().mockResolvedValue(null),
        setChatOverview: jest.fn(),
        invalidateChatOverview: jest.fn(),
        invalidateMessages: jest.fn(),
        setUnreadCount: jest.fn(),
        incrementUnreadCount: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    prismaService = moduleFixture.get<PrismaService>(PrismaService);

    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(async () => {
    // Clean up database in correct order (respecting foreign key constraints)
    await prismaService.message.deleteMany();
    await prismaService.user.deleteMany();
  });

  describe("/auth/register (POST)", () => {
    it("should register a new user successfully", async () => {
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      const response = await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body.name).toBe("John Doe");
      expect(response.body.email).toBe("john@testuser.com");
      expect(response.body).toHaveProperty("message");
    });

    it("should reject registration with mismatched passwords", async () => {
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "DifferentPass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(409);
    });

    it("should reject registration with invalid email", async () => {
      const registerData = {
        name: "John Doe",
        email: "invalid-email",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(400);
    });

    it("should reject registration with existing email", async () => {
      // First registration
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(201);

      // Second registration with same email
      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(409);
    });
  });

  describe("/auth/login (POST)", () => {
    it("should login successfully with valid credentials", async () => {
      // First register a user
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(201);

      // Then login
      const loginData = {
        email: "john@testuser.com",
        password: "SecurePass123!",
      };

      const response = await request(app.getHttpServer())
        .post("/auth/login")
        .send(loginData)
        .expect(200);

      expect(response.body).toHaveProperty("access_token");
      expect(response.body).toHaveProperty("refresh_token");
    });

    it("should reject login with invalid password", async () => {
      // First register a user
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(201);

      // Then try to login with wrong password
      const loginData = {
        email: "john@testuser.com",
        password: "WrongPass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/login")
        .send(loginData)
        .expect(401);
    });

    it("should reject login with non-existent email", async () => {
      const loginData = {
        email: "nonexistent@testuser.com",
        password: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/login")
        .send(loginData)
        .expect(401);
    });
  });

  describe("/auth/forgot-password (POST)", () => {
    it("should send reset code for existing email", async () => {
      // First register a user
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(201);

      // Then request password reset
      const forgotPasswordData = {
        email: "john@testuser.com",
      };

      const response = await request(app.getHttpServer())
        .post("/auth/forgot-password")
        .send(forgotPasswordData)
        .expect(200);

      expect(response.body).toHaveProperty("message");
    });

    it("should handle non-existent email gracefully", async () => {
      const forgotPasswordData = {
        email: "nonexistent@testuser.com",
      };

      const response = await request(app.getHttpServer())
        .post("/auth/forgot-password")
        .send(forgotPasswordData)
        .expect(200);

      expect(response.body).toHaveProperty("message");
    });
  });

  describe("/auth/refresh-token (POST)", () => {
    it("should refresh token successfully", async () => {
      // First register and login to get tokens
      const registerData = {
        name: "John Doe",
        email: "john@testuser.com",
        password: "SecurePass123!",
        confirmPassword: "SecurePass123!",
      };

      await request(app.getHttpServer())
        .post("/auth/register")
        .send(registerData)
        .expect(201);

      const loginData = {
        email: "john@testuser.com",
        password: "SecurePass123!",
      };

      const loginResponse = await request(app.getHttpServer())
        .post("/auth/login")
        .send(loginData)
        .expect(200);

      // Then refresh token
      const refreshData = {
        refresh_token: loginResponse.body.refresh_token,
      };

      const response = await request(app.getHttpServer())
        .post("/auth/refresh-token")
        .send(refreshData)
        .expect(200);

      expect(response.body).toHaveProperty("access_token");
      expect(response.body).toHaveProperty("refresh_token");
    });

    it("should reject invalid refresh token", async () => {
      const refreshData = {
        refresh_token: "invalid-token",
      };

      await request(app.getHttpServer())
        .post("/auth/refresh-token")
        .send(refreshData)
        .expect(401);
    });
  });
});
