import { Test, TestingModule } from "@nestjs/testing";
import { DirectMessageService } from "../direct-message.service";
import { PrismaService } from "../../../../../prisma/prisma.service";
import { CacheService } from "../../../../../shared/infrastructure/services/cache.service";
import { UnreadCounterService } from "../unread-counter.service";

describe("DirectMessageService", () => {
  let service: DirectMessageService;
  let prismaService: jest.Mocked<PrismaService>;
  let cacheService: jest.Mocked<CacheService>;
  let unreadCounterService: jest.Mocked<UnreadCounterService>;

  const mockMessage = {
    id: "msg-123",
    senderId: "user-1",
    receiverId: "user-2",
    content: "Hello!",
    imageUrl: null,
    isRead: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    sender: {
      id: "user-1",
      name: "John Doe",
      profileImage: "profile.jpg",
    },
  };

  beforeEach(async () => {
    const mockPrismaService = {
      $transaction: jest.fn(),
    };

    const mockCacheService = {
      invalidateChatOverview: jest.fn(),
      invalidateMessages: jest.fn(),
    };

    const mockUnreadCounterService = {
      execute: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DirectMessageService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
        {
          provide: UnreadCounterService,
          useValue: mockUnreadCounterService,
        },
      ],
    }).compile();

    service = module.get<DirectMessageService>(DirectMessageService);
    prismaService = module.get(PrismaService);
    cacheService = module.get(CacheService);
    unreadCounterService = module.get(UnreadCounterService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("execute", () => {
    it("should send a message successfully", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      };

      prismaService.$transaction.mockResolvedValue(mockMessage);
      unreadCounterService.execute.mockResolvedValue(1);

      const result = await service.execute(input);

      expect(prismaService.$transaction).toHaveBeenCalled();
      expect(unreadCounterService.execute).toHaveBeenCalledWith(
        "user-2",
        "user-1"
      );
      expect(result).toEqual({
        message: mockMessage,
        unreadCount: 1,
      });
    });

    it("should send a message with image", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Check this out!",
        imageUrl: "https://example.com/image.jpg",
      };

      const messageWithImage = { ...mockMessage, imageUrl: input.imageUrl };
      prismaService.$transaction.mockResolvedValue(messageWithImage);
      unreadCounterService.execute.mockResolvedValue(1);

      const result = await service.execute(input);

      expect(prismaService.$transaction).toHaveBeenCalled();
      expect(result.message.imageUrl).toBe(input.imageUrl);
    });

    it("should handle database errors", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      };

      prismaService.$transaction.mockRejectedValue(new Error("Database error"));

      await expect(service.execute(input)).rejects.toThrow("Database error");
    });

    it("should invalidate cache asynchronously", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      };

      prismaService.$transaction.mockResolvedValue(mockMessage);
      unreadCounterService.execute.mockResolvedValue(1);

      await service.execute(input);

      // Wait for setImmediate to execute
      await new Promise((resolve) => setImmediate(resolve));

      expect(cacheService.invalidateChatOverview).toHaveBeenCalledWith(
        "user-1"
      );
      expect(cacheService.invalidateChatOverview).toHaveBeenCalledWith(
        "user-2"
      );
      expect(cacheService.invalidateMessages).toHaveBeenCalledWith(
        "user-1",
        "user-2"
      );
    });
  });
});
