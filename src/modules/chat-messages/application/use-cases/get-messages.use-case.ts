import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ChatMessage } from "../../domain/entities/chat-message.entity";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetMessagesInput {
  senderId: string;
  receiverId: string;
  page?: number;
  pageSize?: number;
  searchQuery?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface MessageResponse {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  imageUrl?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface GetMessagesOutput {
  messages: MessageResponse[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  conversation: {
    totalMessages: number;
    unreadCount: number;
    lastMessageAt: Date | null;
  };
}

@Injectable()
export class GetMessagesUseCase
  implements UseCase<GetMessagesInput, GetMessagesOutput>
{
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository
  ) {}

  async execute(input: GetMessagesInput): Promise<GetMessagesOutput> {
    const {
      senderId,
      receiverId,
      page = 1,
      pageSize = 50,
      searchQuery,
      startDate,
      endDate,
    } = input;

    // Buscar todas as mensagens da conversa
    const allMessages = await this.chatMessageRepository.getMessages(
      senderId,
      receiverId
    );

    // Aplicar filtros
    let filteredMessages = allMessages;

    if (searchQuery) {
      filteredMessages = filteredMessages.filter((message) =>
        message.content.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (startDate && endDate) {
      filteredMessages = filteredMessages.filter(
        (message) =>
          message.createdAt >= startDate && message.createdAt <= endDate
      );
    }

    // Ordenar por data (mais recentes primeiro)
    filteredMessages.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Aplicar paginação
    const offset = (page - 1) * pageSize;
    const paginatedMessages = filteredMessages.slice(offset, offset + pageSize);
    const totalCount = filteredMessages.length;
    const totalPages = Math.ceil(totalCount / pageSize);

    // Estatísticas da conversa (simplificadas)
    const unreadCount = 0; // Simplificado por enquanto
    const lastMessage = filteredMessages[0]; // Mais recente

    return {
      messages: paginatedMessages.map((message) => ({
        id: message.id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        content: message.content,
        imageUrl: message.imageUrl || undefined,
        isRead: true, // Simplificado por enquanto
        createdAt: message.createdAt,
        updatedAt: message.createdAt, // Simplificado
      })),
      pagination: {
        total: totalCount,
        page,
        pageSize,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
      conversation: {
        totalMessages: allMessages.length,
        unreadCount,
        lastMessageAt: lastMessage?.createdAt || null,
      },
    };
  }
}
