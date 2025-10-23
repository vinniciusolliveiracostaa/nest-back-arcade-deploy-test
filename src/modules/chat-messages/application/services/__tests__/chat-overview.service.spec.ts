import { Test, TestingModule } from "@nestjs/testing";
import { ChatOverviewService } from "../chat-overview.service";
import { PrismaService } from "../../../../../prisma/prisma.service";
import { CacheService } from "../../../../../shared/infrastructure/services/cache.service";

describe("ChatOverviewService", () => {
  let service: ChatOverviewService;
  let prismaService: jest.Mocked<PrismaService>;
  let cacheService: jest.Mocked<CacheService>;

  const mockOverview = [
    {
      id: "user-2",
      name: "Jane Doe",
      username: "jane",
      profile_image: "profile2.jpg",
      last_message_content: "Hello there!",
      last_message_image: null,
      last_message_at: new Date(),
      last_sender_id: "user-2",
      unread_count: 2,
    },
    {
      id: "user-3",
      name: "Bob Smith",
      username: "bob",
      profile_image: "profile3.jpg",
      last_message_content: "How are you?",
      last_message_image: null,
      last_message_at: new Date(),
      last_sender_id: "user-1",
      unread_count: 0,
    },
  ];

  beforeEach(async () => {
    const mockPrismaService = {
      $queryRaw: jest.fn(),
    };

    const mockCacheService = {
      getChatOverview: jest.fn(),
      setChatOverview: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatOverviewService,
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

    service = module.get<ChatOverviewService>(ChatOverviewService);
    prismaService = module.get(PrismaService);
    cacheService = module.get(CacheService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("execute", () => {
    it("should return cached overview when available", async () => {
      const userId = "user-1";
      cacheService.getChatOverview.mockResolvedValue(mockOverview);

      const result = await service.execute(userId);

      expect(cacheService.getChatOverview).toHaveBeenCalledWith(userId);
      expect(prismaService.$queryRaw).not.toHaveBeenCalled();
      expect(result).toEqual(mockOverview);
    });

    it("should fetch from database when cache is empty", async () => {
      const userId = "user-1";
      cacheService.getChatOverview.mockResolvedValue(null);
      prismaService.$queryRaw.mockResolvedValue(mockOverview);

      const result = await service.execute(userId);

      expect(cacheService.getChatOverview).toHaveBeenCalledWith(userId);
      expect(prismaService.$queryRaw).toHaveBeenCalled();
      expect(cacheService.setChatOverview).toHaveBeenCalledWith(
        userId,
        mockOverview
      );
      expect(result).toEqual(mockOverview);
    });

    it("should handle database errors gracefully", async () => {
      const userId = "user-1";
      cacheService.getChatOverview.mockResolvedValue(null);
      prismaService.$queryRaw.mockRejectedValue(new Error("Database error"));

      await expect(service.execute(userId)).rejects.toThrow("Database error");
    });

    it("should handle cache errors gracefully", async () => {
      const userId = "user-1";
      cacheService.getChatOverview.mockRejectedValue(new Error("Cache error"));
      prismaService.$queryRaw.mockResolvedValue(mockOverview);

      const result = await service.execute(userId);

      expect(prismaService.$queryRaw).toHaveBeenCalled();
      expect(result).toEqual(mockOverview);
    });

    it("should execute raw query with correct parameters", async () => {
      const userId = "user-1";
      cacheService.getChatOverview.mockResolvedValue(null);
      prismaService.$queryRaw.mockResolvedValue(mockOverview);

      await service.execute(userId);

      expect(prismaService.$queryRaw).toHaveBeenCalledWith(expect.any(Array));
    });
  });
});
