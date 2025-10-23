import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma/prisma.service";
import { JwtAuthGuard } from "../src/modules/auth/presentation/guards/jwt-auth.guard";

describe("ChatMessages (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  const mockUser = {
    id: "user-1",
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
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockJwtGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    prismaService = moduleFixture.get<PrismaService>(PrismaService);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database
    await prismaService.message.deleteMany();
    await prismaService.chatUnreadCounter.deleteMany();
    await prismaService.user.deleteMany();

    // Create test users
    await prismaService.user.createMany({
      data: [
        {
          id: "user-1",
          name: "John Doe",
          email: "john@example.com",
          password: "hashedpassword",
        },
        {
          id: "user-2",
          name: "Jane Doe",
          email: "jane@example.com",
          password: "hashedpassword",
        },
        {
          id: "user-3",
          name: "Bob Smith",
          email: "bob@example.com",
          password: "hashedpassword",
        },
      ],
    });
  });

  describe("/direct-chat/send-message (POST)", () => {
    it("should send a direct message", async () => {
      const messageData = {
        receiverId: "user-2",
        content: "Hello Jane!",
      };

      const response = await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(201);

      expect(response.body).toHaveProperty("message");
      expect(response.body).toHaveProperty("unreadCount");
      expect(response.body.message.content).toBe("Hello Jane!");
      expect(response.body.message.senderId).toBe("user-1");
      expect(response.body.message.receiverId).toBe("user-2");
      expect(response.body.unreadCount).toBe(1);
    });

    it("should send a message with image URL", async () => {
      const messageData = {
        receiverId: "user-2",
        content: "Check this out!",
        imageUrl: "https://example.com/image.jpg",
      };

      const response = await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(201);

      expect(response.body.message.imageUrl).toBe(
        "https://example.com/image.jpg"
      );
    });

    it("should reject message without content or image", async () => {
      const messageData = {
        receiverId: "user-2",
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
  });

  describe("/direct-chat/send-message/username (POST)", () => {
    it("should send message to user by username", async () => {
      const messageData = {
        username: "jane",
        content: "Hello by username!",
      };

      const response = await request(app.getHttpServer())
        .post("/direct-chat/send-message/username")
        .send(messageData)
        .expect(201);

      expect(response.body.message.content).toBe("Hello by username!");
      expect(response.body.message.receiverId).toBe("user-2");
    });

    it("should reject message to non-existent username", async () => {
      const messageData = {
        username: "nonexistent",
        content: "Hello!",
      };

      await request(app.getHttpServer())
        .post("/direct-chat/send-message/username")
        .send(messageData)
        .expect(404);
    });
  });

  describe("/direct-chat/mark-direct-chat-as-read (POST)", () => {
    beforeEach(async () => {
      // Create a message first
      await prismaService.message.create({
        data: {
          senderId: "user-2",
          receiverId: "user-1",
          content: "Hello John!",
          isRead: false,
        },
      });

      // Create unread counter
      await prismaService.chatUnreadCounter.create({
        data: {
          userId: "user-1",
          otherUserId: "user-2",
          unreadCount: 1,
        },
      });
    });

    it("should mark chat as read", async () => {
      const markAsReadData = {
        otherUserId: "user-2",
      };

      await request(app.getHttpServer())
        .post("/direct-chat/mark-direct-chat-as-read")
        .send(markAsReadData)
        .expect(201);

      // Verify in database
      const message = await prismaService.message.findFirst({
        where: {
          senderId: "user-2",
          receiverId: "user-1",
        },
      });

      expect(message?.isRead).toBe(true);

      const counter = await prismaService.chatUnreadCounter.findUnique({
        where: {
          userId_otherUserId: {
            userId: "user-1",
            otherUserId: "user-2",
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

  describe("/direct-chat/overview (GET)", () => {
    beforeEach(async () => {
      // Create messages for overview
      await prismaService.message.createMany({
        data: [
          {
            senderId: "user-1",
            receiverId: "user-2",
            content: "Hello Jane!",
            isRead: false,
            createdAt: new Date("2024-01-01T10:00:00Z"),
          },
          {
            senderId: "user-2",
            receiverId: "user-1",
            content: "Hi John!",
            isRead: false,
            createdAt: new Date("2024-01-01T11:00:00Z"),
          },
          {
            senderId: "user-1",
            receiverId: "user-3",
            content: "Hello Bob!",
            isRead: false,
            createdAt: new Date("2024-01-01T12:00:00Z"),
          },
        ],
      });
    });

    it("should return chat overview", async () => {
      const response = await request(app.getHttpServer())
        .get("/direct-chat/overview")
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2); // Should have 2 conversations
    });
  });

  describe("Message flow", () => {
    it("should handle complete message flow: send, overview, mark as read", async () => {
      // 1. Send message
      const messageData = {
        receiverId: "user-2",
        content: "Test message flow",
      };

      const sendResponse = await request(app.getHttpServer())
        .post("/direct-chat/send-message")
        .send(messageData)
        .expect(201);

      expect(sendResponse.body.unreadCount).toBe(1);

      // 2. Get overview
      const overviewResponse = await request(app.getHttpServer())
        .get("/direct-chat/overview")
        .expect(200);

      expect(overviewResponse.body.length).toBe(1);
      expect(overviewResponse.body[0].unread_count).toBe(1);

      // 3. Mark as read
      await request(app.getHttpServer())
        .post("/direct-chat/mark-direct-chat-as-read")
        .send({ otherUserId: "user-2" })
        .expect(201);

      // 4. Verify overview updated
      const updatedOverviewResponse = await request(app.getHttpServer())
        .get("/direct-chat/overview")
        .expect(200);

      expect(updatedOverviewResponse.body[0].unread_count).toBe(0);
    });
  });
});
