import { Test, TestingModule } from "@nestjs/testing";
import { MarkChatAsReadUseCase } from "../mark-chat-as-read.use-case";
import { ChatMessageRepository } from "../../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../../domain/repositories/tokens";

describe("MarkChatAsReadUseCase", () => {
  let useCase: MarkChatAsReadUseCase;
  let chatMessageRepository: jest.Mocked<ChatMessageRepository>;

  beforeEach(async () => {
    const mockChatMessageRepository = {
      markAsRead: jest.fn(),
      getAdvancedUnreadCountsForUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarkChatAsReadUseCase,
        {
          provide: CHAT_MESSAGE_REPOSITORY_TOKEN,
          useValue: mockChatMessageRepository,
        },
      ],
    }).compile();

    useCase = module.get<MarkChatAsReadUseCase>(MarkChatAsReadUseCase);
    chatMessageRepository = module.get(CHAT_MESSAGE_REPOSITORY_TOKEN);
  });

  it("should be defined", () => {
    expect(useCase).toBeDefined();
  });

  describe("execute", () => {
    it("should mark chat as read successfully", async () => {
      const input = {
        userId: "user-1",
        otherUserId: "user-2",
      };

      const mockUnreadCounts = {
        "user-1_user-2": 0,
        "user-1_user-3": 5,
      };

      chatMessageRepository.markAsRead.mockResolvedValue(undefined);
      chatMessageRepository.getAdvancedUnreadCountsForUser.mockResolvedValue(
        mockUnreadCounts
      );

      const result = await useCase.execute(input);

      expect(chatMessageRepository.markAsRead).toHaveBeenCalledWith(
        "user-1",
        "user-2"
      );
      expect(
        chatMessageRepository.getAdvancedUnreadCountsForUser
      ).toHaveBeenCalledWith("user-1");
      expect(result).toEqual({
        message: "Chat marcado como lido com sucesso",
        chatId: "user-1_user-2",
        unreadCount: 0,
        markedAt: expect.any(Date),
      });
    });

    it("should handle when unread count is not found", async () => {
      const input = {
        userId: "user-1",
        otherUserId: "user-2",
      };

      const mockUnreadCounts = {
        "user-1_user-3": 5,
      };

      chatMessageRepository.markAsRead.mockResolvedValue(undefined);
      chatMessageRepository.getAdvancedUnreadCountsForUser.mockResolvedValue(
        mockUnreadCounts
      );

      const result = await useCase.execute(input);

      expect(result.unreadCount).toBe(0);
    });

    it("should handle repository errors", async () => {
      const input = {
        userId: "user-1",
        otherUserId: "user-2",
      };

      chatMessageRepository.markAsRead.mockRejectedValue(
        new Error("Repository error")
      );

      await expect(useCase.execute(input)).rejects.toThrow("Repository error");
    });

    it("should generate correct chat key for different user order", async () => {
      const input = {
        userId: "user-2",
        otherUserId: "user-1",
      };

      const mockUnreadCounts = {
        "user-1_user-2": 0,
      };

      chatMessageRepository.markAsRead.mockResolvedValue(undefined);
      chatMessageRepository.getAdvancedUnreadCountsForUser.mockResolvedValue(
        mockUnreadCounts
      );

      const result = await useCase.execute(input);

      expect(result.chatId).toBe("user-1_user-2");
    });
  });
});
