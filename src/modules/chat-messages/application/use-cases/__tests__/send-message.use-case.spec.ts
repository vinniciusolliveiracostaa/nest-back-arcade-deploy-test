import { Test, TestingModule } from "@nestjs/testing";
import { SendMessageUseCase } from "../send-message.use-case";
import { ChatMessageRepository } from "../../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../../domain/repositories/tokens";

describe("SendMessageUseCase", () => {
  let useCase: SendMessageUseCase;
  let chatMessageRepository: jest.Mocked<ChatMessageRepository>;

  const mockMessage = {
    id: "msg-123",
    senderId: "user-1",
    receiverId: "user-2",
    content: "Hello!",
    imageUrl: null,
    isRead: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as any;

  beforeEach(async () => {
    const mockChatMessageRepository = {
      sendMessage: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SendMessageUseCase,
        {
          provide: CHAT_MESSAGE_REPOSITORY_TOKEN,
          useValue: mockChatMessageRepository,
        },
      ],
    }).compile();

    useCase = module.get<SendMessageUseCase>(SendMessageUseCase);
    chatMessageRepository = module.get(CHAT_MESSAGE_REPOSITORY_TOKEN);
  });

  it("should be defined", () => {
    expect(useCase).toBeDefined();
  });

  describe("execute", () => {
    it("should send a text message successfully", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      };

      chatMessageRepository.sendMessage.mockResolvedValue(mockMessage);

      const result = await useCase.execute(input);

      expect(chatMessageRepository.sendMessage).toHaveBeenCalledWith(
        "user-1",
        "user-2",
        "Hello!",
        undefined
      );
      expect(result).toEqual({ message: mockMessage });
    });

    it("should send a message with image", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Check this out!",
        imageUrl: "https://example.com/image.jpg",
      };

      const messageWithImage = { ...mockMessage, imageUrl: input.imageUrl };
      chatMessageRepository.sendMessage.mockResolvedValue(messageWithImage);

      const result = await useCase.execute(input);

      expect(chatMessageRepository.sendMessage).toHaveBeenCalledWith(
        "user-1",
        "user-2",
        "Check this out!",
        "https://example.com/image.jpg"
      );
      expect(result.message.imageUrl).toBe(input.imageUrl);
    });

    it("should handle repository errors", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      };

      chatMessageRepository.sendMessage.mockRejectedValue(
        new Error("Repository error")
      );

      await expect(useCase.execute(input)).rejects.toThrow("Repository error");
    });

    it("should send message with empty content when image is provided", async () => {
      const input = {
        senderId: "user-1",
        receiverId: "user-2",
        content: "",
        imageUrl: "https://example.com/image.jpg",
      };

      const messageWithImage = { ...mockMessage, imageUrl: input.imageUrl };
      chatMessageRepository.sendMessage.mockResolvedValue(messageWithImage);

      const result = await useCase.execute(input);

      expect(chatMessageRepository.sendMessage).toHaveBeenCalledWith(
        "user-1",
        "user-2",
        "",
        "https://example.com/image.jpg"
      );
      expect(result.message.imageUrl).toBe(input.imageUrl);
    });
  });
});
