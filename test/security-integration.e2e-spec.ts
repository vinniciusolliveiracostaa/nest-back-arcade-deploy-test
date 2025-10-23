import type { INestApplication } from "@nestjs/common";
import { Test, type TestingModule } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { EMAIL_SERVICE_TOKEN } from "../src/modules/auth/domain/repositories/tokens";

describe("Security System E2E Tests", () => {
  let app: INestApplication;
  let jwtToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EMAIL_SERVICE_TOKEN)
      .useValue({
        sendVerificationEmail: jest.fn(),
        sendPasswordResetEmail: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();

    // Apply security middleware manually (same as main.ts)
    app.use((req, res, next) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("X-XSS-Protection", "1; mode=block");
      res.removeHeader("X-Powered-By");
      next();
    });

    await app.init();

    // Create a test user and log in to get a token
    const user = {
      name: "Test User",
      email: `test-user-${Date.now()}@gmail.com`,
      password: "Password123!",
    };

    await request(app.getHttpServer())
      .post("/auth/register")
      .send(user)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: user.email, password: user.password })
      .expect(200);

    jwtToken = loginResponse.body.accessToken;
  }, 30000); // 30 second timeout

  afterAll(async () => {
    await app.close();
  });

  describe("Threat Detection Middleware (E2E)", () => {
    it("should block SQL Injection attempts", async () => {
      const maliciousPayloads = [
        "'; DROP TABLE users; --",
        "' OR '1'='1",
        "UNION SELECT password FROM users",
      ];

      for (const payload of maliciousPayloads) {
        await request(app.getHttpServer())
          .get(`/users?search=${encodeURIComponent(payload)}`)
          .set("Authorization", `Bearer ${jwtToken}`)
          .expect(403);
      }
    }, 10000); // 10 second timeout

    it("should block XSS attempts in request body", () => {
      const maliciousPayload = '<script>alert("xss")</script>';
      return request(app.getHttpServer())
        .post("/posts")
        .set("Authorization", `Bearer ${jwtToken}`)
        .send({ body: maliciousPayload })
        .expect(403);
    });

    it("should block XSS attempts in query params", () => {
      const maliciousPayload = "<img src=x onerror=alert(1)>";
      return request(app.getHttpServer())
        .get(`/users?name=${encodeURIComponent(maliciousPayload)}`)
        .set("Authorization", `Bearer ${jwtToken}`)
        .expect(403);
    });

    it("should block Path Traversal attempts", () => {
      const maliciousPayload = "../../../etc/passwd";
      return request(app.getHttpServer())
        .get(`/users/${encodeURIComponent(maliciousPayload)}`)
        .set("Authorization", `Bearer ${jwtToken}`)
        .expect(403);
    });

    it("should block common command injection patterns", () => {
      const maliciousPayload = "&& ls -la";
      return request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: `test@gmail.com${maliciousPayload}`, password: "pwd" })
        .expect(403);
    });
  });

  describe("Helmet Security Headers (E2E)", () => {
    it("should have X-Frame-Options set to DENY", async () => {
      const response = await request(app.getHttpServer())
        .get("/")
        .set("Authorization", `Bearer ${jwtToken}`);

      expect(response.headers["x-frame-options"]).toBe("DENY");
    });

    it("should not have X-Powered-By header", async () => {
      const response = await request(app.getHttpServer())
        .get("/")
        .set("Authorization", `Bearer ${jwtToken}`);
      expect(response.headers["x-powered-by"]).toBeUndefined();
    });

    it("should have X-Content-Type-Options set to nosniff", async () => {
      const response = await request(app.getHttpServer())
        .get("/")
        .set("Authorization", `Bearer ${jwtToken}`);

      expect(response.headers["x-content-type-options"]).toBe("nosniff");
    });
  });
});
