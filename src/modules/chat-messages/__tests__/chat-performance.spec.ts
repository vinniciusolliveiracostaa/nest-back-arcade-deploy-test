import { Test, TestingModule } from "@nestjs/testing";
import { ChatOverviewService } from "../application/services/chat-overview.service";
import { DirectMessageService } from "../application/services/direct-message.service";
import { UnreadCounterService } from "../application/services/unread-counter.service";
import { PrismaService } from "../../../prisma/prisma.service";
import { CacheService } from "../../../shared/infrastructure/services/cache.service";

describe("Chat Performance Tests", () => {
  let chatOverviewService: ChatOverviewService;
  let directMessageService: DirectMessageService;
  let unreadCounterService: UnreadCounterService;
  let prismaService: jest.Mocked<PrismaService>;
  let cacheService: jest.Mocked<CacheService>;

  beforeEach(async () => {
    const mockPrismaService = {
      $queryRaw: jest.fn(),
      $transaction: jest.fn(),
      chatUnreadCounter: {
        upsert: jest
          .fn()
          .mockResolvedValue({
            unreadCount: 1,
            userId: "user-2",
            otherUserId: "user-1",
          }),
      },
    };

    const mockCacheService = {
      getChatOverview: jest.fn(),
      setChatOverview: jest.fn(),
      invalidateChatOverview: jest.fn(),
      invalidateMessages: jest.fn(),
      setUnreadCount: jest.fn(),
      incrementUnreadCount: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatOverviewService,
        DirectMessageService,
        UnreadCounterService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
      ],
    }).compile();

    chatOverviewService = module.get<ChatOverviewService>(ChatOverviewService);
    directMessageService =
      module.get<DirectMessageService>(DirectMessageService);
    unreadCounterService =
      module.get<UnreadCounterService>(UnreadCounterService);
    prismaService = module.get(PrismaService);
    cacheService = module.get(CacheService);
  });

  describe("Cache Performance", () => {
    it("should use cache for repeated overview requests", async () => {
      const userId = "user-1";
      const mockOverview = [{ id: "user-2", name: "Jane Doe" }];

      // First call - should hit database
      cacheService.getChatOverview.mockResolvedValue(null);
      prismaService.$queryRaw.mockResolvedValue(mockOverview);

      const startTime1 = Date.now();
      await chatOverviewService.execute(userId);
      const time1 = Date.now() - startTime1;

      // Second call - should hit cache
      cacheService.getChatOverview.mockResolvedValue(mockOverview);

      const startTime2 = Date.now();
      await chatOverviewService.execute(userId);
      const time2 = Date.now() - startTime2;

      // Cache should be faster (or at least not slower)
      expect(time2).toBeLessThanOrEqual(time1 + 10); // Allow small variance
      expect(cacheService.getChatOverview).toHaveBeenCalledTimes(2);
      expect(prismaService.$queryRaw).toHaveBeenCalledTimes(1);
    });

    it("should handle cache invalidation efficiently", async () => {
      const senderId = "user-1";
      const receiverId = "user-2";
      const mockMessage = { id: "msg-1", content: "Hello" };

      prismaService.$transaction.mockResolvedValue(mockMessage);

      await directMessageService.execute({
        senderId,
        receiverId,
        content: "Hello",
        imageUrl: undefined,
      });

      // Wait for async cache invalidation
      await new Promise((resolve) => setImmediate(resolve));

      expect(cacheService.invalidateChatOverview).toHaveBeenCalledWith(
        senderId
      );
      expect(cacheService.invalidateChatOverview).toHaveBeenCalledWith(
        receiverId
      );
      expect(cacheService.invalidateMessages).toHaveBeenCalledWith(
        senderId,
        receiverId
      );
    });
  });

  describe("Database Query Performance", () => {
    it("should use optimized raw query for overview", async () => {
      const userId = "user-1";
      cacheService.getChatOverview.mockResolvedValue(null);

      await chatOverviewService.execute(userId);

      const callArgs = prismaService.$queryRaw.mock.calls[0];
      expect(callArgs[0][0]).toMatch(/WITH.*conversation_users.*AS/i);
    });

    it("should use transactions for message sending", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello",
        imageUrl: undefined,
      };

      const mockMessage = { id: "msg-1", content: "Hello" };
      prismaService.$transaction.mockResolvedValue(mockMessage);

      await directMessageService.execute(input);

      expect(prismaService.$transaction).toHaveBeenCalled();
    });

    it("should use upsert for unread counters", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      const mockCounter = {
        unreadCount: 1,
        userId: receiverId,
        otherUserId: senderId,
      };
      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockResolvedValue(
        mockCounter
      );

      // Usar o serviço real que está sendo testado
      const result = await unreadCounterService.execute(receiverId, senderId);

      expect(result).toBe(1);
      expect(prismaService.chatUnreadCounter.upsert).toHaveBeenCalledWith({
        where: {
          userId_otherUserId: {
            userId: receiverId,
            otherUserId: senderId,
          },
        },
        update: {
          unreadCount: { increment: 1 },
          lastMessageAt: expect.any(Date),
        },
        create: {
          userId: receiverId,
          otherUserId: senderId,
          unreadCount: 1,
          lastMessageAt: expect.any(Date),
        },
      });
    });
  });

  describe("Concurrent Operations", () => {
    it("should handle concurrent message sends", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello",
        imageUrl: undefined,
      };

      const mockMessage = { id: "msg-1", content: "Hello" };
      prismaService.$transaction.mockResolvedValue(mockMessage);

      // Simulate concurrent sends
      const promises = Array.from({ length: 5 }, () =>
        directMessageService.execute(input)
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(5);
      expect(prismaService.$transaction).toHaveBeenCalledTimes(5);
    });

    it("should handle concurrent overview requests", async () => {
      const userId = "user-1";
      const mockOverview = [{ id: "user-2", name: "Jane Doe" }];

      cacheService.getChatOverview.mockResolvedValue(null);
      prismaService.$queryRaw.mockResolvedValue(mockOverview);

      // Simulate concurrent requests
      const promises = Array.from({ length: 3 }, () =>
        chatOverviewService.execute(userId)
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      // Should hit database at least once
      expect(prismaService.$queryRaw).toHaveBeenCalled();
    });
  });

  describe("Error Handling Performance", () => {
    it("should handle database failures gracefully with cache fallback", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockRejectedValue(
        new Error("DB Error")
      );
      cacheService.incrementUnreadCount.mockResolvedValue(1);

      const startTime = Date.now();
      const result = await unreadCounterService.execute(receiverId, senderId);
      const time = Date.now() - startTime;

      expect(result).toBe(1);
      expect(time).toBeLessThan(1000); // Should complete quickly
      expect(cacheService.incrementUnreadCount).toHaveBeenCalledWith(
        receiverId,
        senderId
      );
    });

    it("should handle cache failures gracefully", async () => {
      const userId = "user-1";
      const mockOverview = [{ id: "user-2", name: "Jane Doe" }];

      // Primeiro retorna null (cache miss), depois falha
      cacheService.getChatOverview
        .mockResolvedValueOnce(null)
        .mockRejectedValueOnce(new Error("Cache Error"));
      prismaService.$queryRaw.mockResolvedValue(mockOverview);

      const result = await chatOverviewService.execute(userId);

      expect(result).toEqual(mockOverview);
      expect(prismaService.$queryRaw).toHaveBeenCalled();
    });
  });
});
