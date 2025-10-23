import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetChatsForUserInput {
  userId: string;
}

export interface ChatPreview {
  id: string;
  profileImage?: string;
  imageUrl?: string;
  name: string;
  lastMessage: string;
  unreadCount: number;
  IsPublic?: boolean;
  isGroup: boolean;
}

export interface GetChatsForUserOutput {
  chats: ChatPreview[];
  count: number;
}

@Injectable()
export class GetChatsForUserUseCase
  implements UseCase<GetChatsForUserInput, GetChatsForUserOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(input: GetChatsForUserInput): Promise<GetChatsForUserOutput> {
    const { userId } = input;

    const chats = await this.chatMessageRepository.getChatsForUser(userId);

    return {
      chats: chats.map((chat) => ({
        id: chat.id,
        profileImage: chat.profileImage,
        imageUrl: chat.imageUrl,
        name: chat.name,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount,
        isGroup: chat.isGroup,
      })),
      count: chats.length,
    };
  }
}

@Injectable()
export class GetDirectChatsForUserUseCase
  implements UseCase<GetChatsForUserInput, GetChatsForUserOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(input: GetChatsForUserInput): Promise<GetChatsForUserOutput> {
    const { userId } = input;
    const chats =
      await this.chatMessageRepository.getDirectChatsForUser(userId);
    return {
      chats: chats.map((chat) => ({
        id: chat.id,
        profileImage: chat.profileImage,
        imageUrl: chat.imageUrl,
        name: chat.name,
        lastMessage: chat.lastMessage,
        lastMessageDate: chat.lastMessageDate,
        lastMessageTime: chat.lastMessageTime,
        unreadCount: chat.unreadCount,
        isGroup: chat.isGroup,
        isOnline: chat.isOnline,
      })),
      count: chats.length,
    };
  }
}

@Injectable()
export class GetGroupChatsForUserUseCase
  implements UseCase<GetChatsForUserInput, GetChatsForUserOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(input: GetChatsForUserInput): Promise<GetChatsForUserOutput> {
    const { userId } = input;
    const chats = await this.chatMessageRepository.getGroupChatsForUser(userId);
    return {
      chats: chats.map((chat) => ({
        id: chat.id,
        profileImage: chat.profileImage,
        imageUrl: chat.imageUrl,
        name: chat.name,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount,
        isGroup: chat.isGroup,
        IsPublic: chat.isPublic,
        memberCount: chat.memberCount,
        communityName: chat.communityName,
      })),
      count: chats.length,
    };
  }
}
