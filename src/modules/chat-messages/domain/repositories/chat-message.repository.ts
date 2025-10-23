import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import { ChatMessage } from "../entities/chat-message.entity";

export interface ChatMessageRepository extends BaseRepository<ChatMessage> {
  sendMessage(
    senderId: string,
    receiverId: string,
    content: string,
    imageUrl?: string
  ): Promise<ChatMessage>;
  getMessages(senderId: string, receiverId: string): Promise<ChatMessage[]>;
  getChatsForUser(userId: string): Promise<any[]>;
  getDirectChatsForUser(userId: string): Promise<any[]>;
  getGroupChatsForUser(userId: string): Promise<any[]>;
  markAsRead(userId: string, otherUserId: string): Promise<void>;
  markGroupAsRead(userId: string, groupId: string): Promise<void>;
  markChatAsReadWhenOpened(userId: string, otherUserId: string): Promise<void>;
  markGroupChatAsReadWhenOpened(userId: string, groupId: string): Promise<void>;
  getAdvancedUnreadCountsForUser(
    userId: string
  ): Promise<{ [chatId: string]: number }>;
}
