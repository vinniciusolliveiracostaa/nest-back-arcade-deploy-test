import { Test, TestingModule } from "@nestjs/testing";
import { GetMessagesUseCase } from "../get-messages.use-case";
import { ChatMessageRepository } from "../../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../../domain/repositories/tokens";

describe("GetMessagesUseCase", () => {
  let useCase: GetMessagesUseCase;
  let chatMessageRepository: jest.Mocked<ChatMessageRepository>;

  const mockMessages = [
    {
      id: "msg-1",
      senderId: "user-1",
      receiverId: "user-2",
      content: "Hello!",
      imageUrl: null,
      createdAt: new Date("2024-01-01T11:00:00Z"),
    },
    {
      id: "msg-2",
      senderId: "user-2",
      receiverId: "user-1",
      content: "Hi there!",
      imageUrl: null,
      createdAt: new Date("2024-01-01T10:00:00Z"),
    },
  ] as any[];

  beforeEach(async () => {
    const mockChatMessageRepository = {
      getMessages: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetMessagesUseCase,
        {
          provide: CHAT_MESSAGE_REPOSITORY_TOKEN,
          useValue: mockChatMessageRepository,
        },
      ],
    }).compile();

    useCase = module.get<GetMessagesUseCase>(GetMessagesUseCase);
    chatMessageRepository = module.get(CHAT_MESSAGE_REPOSITORY_TOKEN);
  });

  it("should be defined", () => {
    expect(useCase).toBeDefined();
  });

  describe("execute", () => {
    it("should get messages between users successfully", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        page: 1,
        pageSize: 20,
      };

      chatMessageRepository.getMessages.mockResolvedValue(mockMessages);

      const result = await useCase.execute(input);

      expect(chatMessageRepository.getMessages).toHaveBeenCalledWith(
        "user-1",
        "user-2"
      );
      expect(result.messages).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.pageSize).toBe(20);
    });

    it("should apply search filter", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        searchQuery: "Hello",
      };

      chatMessageRepository.getMessages.mockResolvedValue(mockMessages);

      const result = await useCase.execute(input);

      expect(result.messages).toHaveLength(1);
      expect(result.messages[0].content).toBe("Hello!");
    });

    it("should apply date filters", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        startDate: new Date("2024-01-01T10:30:00Z"),
        endDate: new Date("2024-01-01T11:30:00Z"),
      };

      chatMessageRepository.getMessages.mockResolvedValue(mockMessages);

      const result = await useCase.execute(input);

      expect(result.messages).toHaveLength(1);
    });

    it("should handle pagination correctly", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        page: 2,
        pageSize: 1,
      };

      chatMessageRepository.getMessages.mockResolvedValue(mockMessages);

      const result = await useCase.execute(input);

      expect(result.messages).toHaveLength(1);
      expect(result.pagination.page).toBe(2);
      expect(result.pagination.hasNext).toBe(false);
      expect(result.pagination.hasPrevious).toBe(true);
    });

    it("should handle empty messages result", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
      };

      chatMessageRepository.getMessages.mockResolvedValue([]);

      const result = await useCase.execute(input);

      expect(result.messages).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.conversation.totalMessages).toBe(0);
    });

    it("should handle repository errors", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
      };

      chatMessageRepository.getMessages.mockRejectedValue(
        new Error("Repository error")
      );

      await expect(useCase.execute(input)).rejects.toThrow("Repository error");
    });

    it("should use default pagination when not provided", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
      };

      chatMessageRepository.getMessages.mockResolvedValue(mockMessages);

      const result = await useCase.execute(input);

      expect(result.pagination.page).toBe(1);
      expect(result.pagination.pageSize).toBe(50);
    });

    it("should sort messages by date (newest first)", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
      };

      chatMessageRepository.getMessages.mockResolvedValue(mockMessages);

      const result = await useCase.execute(input);

      expect(result.messages[0].id).toBe("msg-1"); // More recent
      expect(result.messages[1].id).toBe("msg-2"); // Less recent
    });
  });
});
