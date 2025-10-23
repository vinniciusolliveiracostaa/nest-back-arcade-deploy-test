import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { ChatMessagesModule } from "../chat-messages.module";
import { PrismaService } from "../../../prisma/prisma.service";
import { CacheService } from "../../../shared/infrastructure/services/cache.service";
import { JwtAuthGuard } from "../../auth/presentation/guards/jwt-auth.guard";
import { ConfigService } from "@nestjs/config";
import { ErrorTrackingService } from "../../../shared/infrastructure/services/error-tracking.service";

jest.setTimeout(20000);

describe("DirectChat Integration", () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let cacheService: CacheService;

  const user1Id = "550e8400-e29b-41d4-a716-446655440000";
  const user2Id = "7ba7b810-9dad-41d1-80b4-00c04fd430c8";

  const mockUser = {
    id: user1Id,
    name: "John Doe",
    email: "john@example.com",
  };

  const mockJwtGuard = {
    canActivate: jest.fn().mockImplementation((context) => {
      const request = context.switchToHttp().getRequest();
      request.user = mockUser;
      return true;
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ChatMessagesModule],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: jest.fn() })
      .overrideProvider(ErrorTrackingService)
      .useValue({
        captureException: jest.fn(),
        captureMessage: jest.fn(),
        captureWarning: jest.fn(),
        captureInfo: jest.fn(),
        captureEvent: jest.fn(),
        setUser: jest.fn(),
        setTag: jest.fn(),
        setExtra: jest.fn(),
        setContext: jest.fn(),
        flush: jest.fn(),
        close: jest.fn(),
      })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockJwtGuard)
      .overrideProvider(CacheService)
      .useValue({
        getChatOverview: jest.fn().mockResolvedValue(null),
        setChatOverview: jest.fn(),
        invalidateChatOverview: jest.fn(),
        invalidateMessages: jest.fn(),
        setUnreadCount: jest.fn(),
        resetUnreadCount: jest.fn(),
        incrementUnreadCount: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new (require("@nestjs/common").ValidationPipe)({
        whitelist: true,
        forbidNonWhitelisted: true,
      })
    );
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    cacheService = moduleFixture.get<CacheService>(CacheService);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    if (prismaService.message) await prismaService.message.deleteMany();
    if (prismaService.chatUnreadCounter)
      await prismaService.chatUnreadCounter.deleteMany();
    if (prismaService.comment) await prismaService.comment.deleteMany();
    if (prismaService.like) await prismaService.like.deleteMany();
    if (prismaService.post) await prismaService.post.deleteMany();
    if (prismaService.communityMember)
      await prismaService.communityMember.deleteMany();
    if (prismaService.communityJoinRequest)
      await prismaService.communityJoinRequest.deleteMany();
    if (prismaService.follow) await prismaService.follow.deleteMany();
    if (prismaService.groupChatMember)
      await prismaService.groupChatMember.deleteMany();
    if (prismaService.groupChatJoinRequest)
      await prismaService.groupChatJoinRequest.deleteMany();
    if (prismaService.groupMessage)
      await prismaService.groupMessage.deleteMany();
    if (prismaService.notification)
      await prismaService.notification.deleteMany();
    if (prismaService.transaction) await prismaService.transaction.deleteMany();
    if (prismaService.userItem) await prismaService.userItem.deleteMany();
    if (prismaService.invalidatedToken)
      await prismaService.invalidatedToken.deleteMany();
    if (prismaService.refreshToken)
      await prismaService.refreshToken.deleteMany();
    await prismaService.user.deleteMany();

    // Create test users
    await prismaService.user.createMany({
      data: [
        {
          id: user1Id,
          name: "John Doe",
          email: "john@example.com",
          password: "hashedpassword",
        },
        {
          id: user2Id,
          name: "Jane Doe",
          email: "jane@example.com",
          password: "hashedpassword",
        },
      ],
    });
  });

  describe("POST /direct-chat/send-message", () => {
    it("should send a direct message successfully", async () => {
      const messageData = {
        receiverId: user2Id,
        content: "Hello Jane!",
      };

      const response = await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(201);

      expect(response.body).toHaveProperty("message");
      expect(response.body).toHaveProperty("unreadCount");
      expect(response.body.message.content).toBe("Hello Jane!");
      expect(response.body.message.senderId).toBe(user1Id);
      expect(response.body.message.receiverId).toBe(user2Id);
      expect(response.body.unreadCount).toBe(1);
    });

    it("should reject message without content or image", async () => {
      const messageData = {
        receiverId: user2Id,
      };

      await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(400);
    });

    it("should reject message with invalid receiverId", async () => {
      const messageData = {
        receiverId: "invalid-uuid",
        content: "Hello!",
      };

      await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(400);
    });

    it("should reject message with content too long", async () => {
      const messageData = {
        receiverId: user2Id,
        content: "a".repeat(2001), // More than 2000 characters
      };

      await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(400);
    });
  });

  describe("POST /direct-chat/mark-direct-chat-as-read", () => {
    beforeEach(async () => {
      // Create a message first
      await prismaService.message.create({
        data: {
          senderId: user2Id,
          receiverId: user1Id,
          content: "Hello John!",
          isRead: false,
        },
      });

      // Create unread counter
      await prismaService.chatUnreadCounter.create({
        data: {
          userId: user1Id,
          otherUserId: user2Id,
          unreadCount: 1,
        },
      });
    });

    it("should mark chat as read successfully", async () => {
      const markAsReadData = {
        otherUserId: user2Id,
      };

      const response = await request(app.getHttpServer())
        .post("/direct-chat/mark-direct-chat-as-read")
        .send(markAsReadData)
        .expect(201);

      // Verify message is marked as read
      const message = await prismaService.message.findFirst({
        where: {
          senderId: user2Id,
          receiverId: user1Id,
        },
      });

      expect(message?.isRead).toBe(true);

      // Verify counter is reset
      const counter = await prismaService.chatUnreadCounter.findUnique({
        where: {
          userId_otherUserId: {
            userId: user1Id,
            otherUserId: user2Id,
          },
        },
      });

      expect(counter?.unreadCount).toBe(0);
    });

    it("should reject with invalid otherUserId", async () => {
      const markAsReadData = {
        otherUserId: "invalid-uuid",
      };

      await request(app.getHttpServer())
        .post("/direct-chat/mark-direct-chat-as-read")
        .send(markAsReadData)
        .expect(400);
    });
  });

  describe("GET /direct-chat/overview", () => {
    beforeEach(async () => {
      // Create messages for overview
      await prismaService.message.createMany({
        data: [
          {
            senderId: user1Id,
            receiverId: user2Id,
            content: "Hello Jane!",
            isRead: false,
            createdAt: new Date("2024-01-01T10:00:00Z"),
          },
          {
            senderId: user2Id,
            receiverId: user1Id,
            content: "Hi John!",
            isRead: false,
            createdAt: new Date("2024-01-01T11:00:00Z"),
          },
        ],
      });
    });

    it("should return chat overview", async () => {
      const response = await request(app.getHttpServer())
        .get("/direct-chat/direct-chats")
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });
  });
});
