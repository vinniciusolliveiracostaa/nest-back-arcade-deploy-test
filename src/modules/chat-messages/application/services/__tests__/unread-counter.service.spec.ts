import { Test, TestingModule } from "@nestjs/testing";
import { UnreadCounterService } from "../unread-counter.service";
import { PrismaService } from "../../../../../prisma/prisma.service";
import { CacheService } from "../../../../../shared/infrastructure/services/cache.service";

describe("UnreadCounterService", () => {
  let service: UnreadCounterService;
  let prismaService: jest.Mocked<PrismaService>;
  let cacheService: jest.Mocked<CacheService>;

  const mockCounter = {
    userId: "user-2",
    otherUserId: "user-1",
    unreadCount: 3,
    lastMessageAt: new Date(),
  };

  beforeEach(async () => {
    const mockPrismaService = {
      chatUnreadCounter: {
        upsert: jest.fn(),
      },
    };

    const mockCacheService = {
      setUnreadCount: jest.fn(),
      incrementUnreadCount: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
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

    service = module.get<UnreadCounterService>(UnreadCounterService);
    prismaService = module.get(PrismaService);
    cacheService = module.get(CacheService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("execute", () => {
    it("should increment existing counter", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockResolvedValue(
        mockCounter
      );

      const result = await service.execute(receiverId, senderId);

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

      expect(result).toBe(3);
    });

    it("should create new counter when it does not exist", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      const newCounter = { ...mockCounter, unreadCount: 1 };
      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockResolvedValue(
        newCounter
      );

      const result = await service.execute(receiverId, senderId);

      expect(result).toBe(1);
    });

    it("should handle database errors and fallback to cache", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockRejectedValue(
        new Error("DB Error")
      );
      cacheService.incrementUnreadCount.mockResolvedValue(1);

      const result = await service.execute(receiverId, senderId);

      expect(cacheService.incrementUnreadCount).toHaveBeenCalledWith(
        receiverId,
        senderId
      );
      expect(result).toBe(1);
    });

    it("should update cache asynchronously", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockResolvedValue(
        mockCounter
      );

      await service.execute(receiverId, senderId);

      // Wait for setImmediate to execute
      await new Promise((resolve) => setImmediate(resolve));

      expect(cacheService.setUnreadCount).toHaveBeenCalledWith(
        receiverId,
        senderId,
        3
      );
    });

    it("should handle cache fallback when database fails", async () => {
      const receiverId = "user-2";
      const senderId = "user-1";

      (prismaService.chatUnreadCounter.upsert as jest.Mock).mockRejectedValue(
        new Error("DB Error")
      );
      cacheService.incrementUnreadCount.mockResolvedValue(5);

      const result = await service.execute(receiverId, senderId);

      expect(result).toBe(5);
    });
  });
});
