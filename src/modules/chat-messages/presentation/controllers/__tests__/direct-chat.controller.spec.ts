import { Test, TestingModule } from "@nestjs/testing";
import { DirectChatController } from "../direct-chat.controller";
import { SendMessageUseCase } from "../../../application/use-cases/send-message.use-case";
import { GetMessagesUseCase } from "../../../application/use-cases/get-messages.use-case";
import { MarkChatAsReadUseCase } from "../../../application/use-cases/mark-chat-as-read.use-case";
import { DirectMessageService } from "../../../application/services/direct-message.service";
import { ChatOverviewService } from "../../../application/services/chat-overview.service";
import { MarkChatAsReadService } from "../../../application/services/mark-chat-as-read.service";
import { LocalUploadService } from "../../../../cloudinarys/infrastructure/services/local-upload.service";
import { PrismaUserProfileRepository } from "../../../../user/infrastructure/repositories/prisma-user-profile.repository";
import { GetDirectChatsForUserUseCase } from "../../../application/use-cases/get-chats-for-user.use-case";
import { SendDirectMessageDto } from "../../dtos/send-direct-message.dto";
import { MarkAsReadDto } from "../../dtos/mark-chat-as-read.dto";
import { BadRequestException, NotFoundException } from "@nestjs/common";

describe("DirectChatController", () => {
  let controller: DirectChatController;
  let sendMessageUseCase: jest.Mocked<SendMessageUseCase>;
  let getMessagesUseCase: jest.Mocked<GetMessagesUseCase>;
  let markChatAsReadUseCase: jest.Mocked<MarkChatAsReadUseCase>;
  let directMessageService: jest.Mocked<DirectMessageService>;
  let chatOverviewService: jest.Mocked<ChatOverviewService>;
  let markChatAsReadService: jest.Mocked<MarkChatAsReadService>;
  let localUploadService: jest.Mocked<LocalUploadService>;
  let userProfileRepository: jest.Mocked<PrismaUserProfileRepository>;
  let getDirectChatsForUserUseCase: jest.Mocked<GetDirectChatsForUserUseCase>;

  const mockMessage = {
    id: "msg-1",
    content: "Test message",
    senderId: "user-1",
    receiverId: "user-2",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUser = {
    id: "user-2",
    name: "Test User",
    username: "testuser",
    profile_image: "profile.jpg",
  } as any;

  beforeEach(async () => {
    const mockSendMessageUseCase = {
      execute: jest.fn(),
    };

    const mockGetMessagesUseCase = {
      execute: jest.fn(),
    };

    const mockMarkChatAsReadUseCase = {
      execute: jest.fn(),
    };

    const mockDirectMessageService = {
      execute: jest.fn(),
    };

    const mockChatOverviewService = {
      execute: jest.fn(),
    };

    const mockMarkChatAsReadService = {
      execute: jest.fn(),
    };

    const mockLocalUploadService = {
      uploadImage: jest.fn(),
    };

    const mockUserProfileRepository = {
      searchUsers: jest.fn(),
    };

    const mockGetDirectChatsForUserUseCase = {
      execute: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DirectChatController],
      providers: [
        {
          provide: SendMessageUseCase,
          useValue: mockSendMessageUseCase,
        },
        {
          provide: GetMessagesUseCase,
          useValue: mockGetMessagesUseCase,
        },
        {
          provide: MarkChatAsReadUseCase,
          useValue: mockMarkChatAsReadUseCase,
        },
        {
          provide: DirectMessageService,
          useValue: mockDirectMessageService,
        },
        {
          provide: ChatOverviewService,
          useValue: mockChatOverviewService,
        },
        {
          provide: MarkChatAsReadService,
          useValue: mockMarkChatAsReadService,
        },
        {
          provide: LocalUploadService,
          useValue: mockLocalUploadService,
        },
        {
          provide: PrismaUserProfileRepository,
          useValue: mockUserProfileRepository,
        },
        {
          provide: GetDirectChatsForUserUseCase,
          useValue: mockGetDirectChatsForUserUseCase,
        },
      ],
    }).compile();

    controller = module.get<DirectChatController>(DirectChatController);
    sendMessageUseCase = module.get(SendMessageUseCase);
    getMessagesUseCase = module.get(GetMessagesUseCase);
    markChatAsReadUseCase = module.get(MarkChatAsReadUseCase);
    directMessageService = module.get(DirectMessageService);
    chatOverviewService = module.get(ChatOverviewService);
    markChatAsReadService = module.get(MarkChatAsReadService);
    localUploadService = module.get(LocalUploadService);
    userProfileRepository = module.get(PrismaUserProfileRepository);
    getDirectChatsForUserUseCase = module.get(GetDirectChatsForUserUseCase);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("sendDirectMessage", () => {
    it("should send a text message successfully", async () => {
      const dto: SendDirectMessageDto = {
        receiverId: "user-2",
        content: "Hello!",
      };

      const mockResult = {
        message: mockMessage,
        unreadCount: 1,
      };

      directMessageService.execute.mockResolvedValue(mockResult);

      const result = await controller.sendDirectMessage(dto, null, "user-1", {
        ip: "127.0.0.1",
      });

      expect(directMessageService.execute).toHaveBeenCalledWith({
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      });
      expect(result).toEqual(mockResult);
    });

    it("should send a message with image upload", async () => {
      const dto: SendDirectMessageDto = {
        receiverId: "user-2",
        content: "Check this image!",
      };

      const mockFile = {
        fieldname: "image",
        originalname: "test.jpg",
        encoding: "7bit",
        mimetype: "image/jpeg",
        size: 1024,
        buffer: Buffer.from("test"),
        stream: null,
        destination: null,
        filename: "test.jpg",
        path: null,
      };

      const mockUploadResult = {
        secure_url: "https://example.com/image.jpg",
        filename: "test.jpg",
        provider: "local" as const,
      };

      const mockResult = {
        message: mockMessage,
        unreadCount: 1,
      };

      localUploadService.uploadImage.mockResolvedValue(mockUploadResult);
      directMessageService.execute.mockResolvedValue(mockResult);

      const result = await controller.sendDirectMessage(
        dto,
        mockFile as any,
        "user-1",
        { ip: "127.0.0.1" }
      );

      expect(localUploadService.uploadImage).toHaveBeenCalledWith(
        mockFile,
        "chats"
      );
      expect(directMessageService.execute).toHaveBeenCalledWith({
        senderId: "user-1",
        receiverId: "user-2",
        content: "Check this image!",
        imageUrl: "https://example.com/image.jpg",
      });
      expect(result).toEqual(mockResult);
    });

    it("should reject empty message", async () => {
      const dto: SendDirectMessageDto = {
        receiverId: "user-2",
        content: "",
      };

      await expect(
        controller.sendDirectMessage(dto, null, "user-1", { ip: "127.0.0.1" })
      ).rejects.toThrow(BadRequestException);
    });

    it("should handle upload errors", async () => {
      const dto: SendDirectMessageDto = {
        receiverId: "user-2",
        content: "Test",
      };

      const mockFile = {
        fieldname: "image",
        originalname: "test.jpg",
        encoding: "7bit",
        mimetype: "image/jpeg",
        size: 1024,
        buffer: Buffer.from("test"),
        stream: null,
        destination: null,
        filename: "test.jpg",
        path: null,
      };

      localUploadService.uploadImage.mockRejectedValue(
        new Error("Upload failed")
      );

      await expect(
        controller.sendDirectMessage(dto, mockFile as any, "user-1", {
          ip: "127.0.0.1",
        })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe("sendMessageToUsername", () => {
    it("should send message to user by username", async () => {
      const body = {
        username: "testuser",
        content: "Hello!",
      };

      const mockResult = {
        message: mockMessage,
        unreadCount: 1,
      };

      userProfileRepository.searchUsers.mockResolvedValue([mockUser]);
      directMessageService.execute.mockResolvedValue(mockResult);

      const result = await controller.sendMessageToUsername(body, "user-1", {
        ip: "127.0.0.1",
      });

      expect(userProfileRepository.searchUsers).toHaveBeenCalledWith({
        name: "testuser",
        limit: 1,
      });
      expect(directMessageService.execute).toHaveBeenCalledWith({
        senderId: "user-1",
        receiverId: "user-2",
        content: "Hello!",
        imageUrl: undefined,
      });
      expect(result).toEqual(mockResult);
    });

    it("should throw error when user not found", async () => {
      const body = {
        username: "nonexistent",
        content: "Hello!",
      };

      userProfileRepository.searchUsers.mockResolvedValue([]);

      await expect(
        controller.sendMessageToUsername(body, "user-1", { ip: "127.0.0.1" })
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("markDirectChatAsRead", () => {
    it("should mark chat as read", async () => {
      const body: MarkAsReadDto = {
        otherUserId: "user-2",
      };

      markChatAsReadService.execute.mockResolvedValue(undefined);

      await controller.markDirectChatAsRead(body, "user-1", {
        ip: "127.0.0.1",
      });

      expect(markChatAsReadService.execute).toHaveBeenCalledWith({
        userId: "user-1",
        otherUserId: "user-2",
      });
    });
  });
});
