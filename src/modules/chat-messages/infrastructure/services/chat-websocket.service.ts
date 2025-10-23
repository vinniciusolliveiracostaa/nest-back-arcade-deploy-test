import { Injectable, Logger, Inject } from "@nestjs/common";
import { Server } from "socket.io";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { MarkChatAsReadUseCase } from "../../application/use-cases/mark-chat-as-read.use-case";
import { MarkGroupChatAsReadUseCase } from "../../application/use-cases/mark-group-chat-as-read.use-case";
import { MarkChatAsReadWhenOpenedUseCase } from "../../application/use-cases/mark-chat-as-read-when-opened.use-case";
import { MarkGroupChatAsReadWhenOpenedUseCase } from "../../application/use-cases/mark-group-chat-as-read-when-opened.use-case";
import { AuthenticatedSocket } from "../interfaces/authenticated-socket.interface";
import { CHAT_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

@Injectable()
export class ChatWebSocketService {
  private readonly logger = new Logger(ChatWebSocketService.name);

  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY_TOKEN)
    private readonly chatMessageRepository: ChatMessageRepository,
    private readonly markChatAsReadUseCase: MarkChatAsReadUseCase,
    private readonly markGroupChatAsReadUseCase: MarkGroupChatAsReadUseCase,
    private readonly markChatAsReadWhenOpenedUseCase: MarkChatAsReadWhenOpenedUseCase,
    private readonly markGroupChatAsReadWhenOpenedUseCase: MarkGroupChatAsReadWhenOpenedUseCase
  ) {}

  // ✅ SERVIÇO DE MARCAÇÃO DE LEITURA
  async markChatAsRead(
    socket: AuthenticatedSocket,
    otherUserId: string,
    server: Server
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    if (!otherUserId || otherUserId.trim().length === 0) {
      socket.emit("error", { message: "ID do usuário é obrigatório" });
      return;
    }

    try {
      this.logger.log(
        `✅ User ${socket.userId} marking chat as read with ${otherUserId} from IP ${socket.handshake.address}`
      );

      await this.chatMessageRepository.markAsRead(socket.userId, otherUserId);

      const unreadCounts =
        await this.chatMessageRepository.getAdvancedUnreadCountsForUser(
          socket.userId
        );
      const chatKey = this.getChatKey(socket.userId, otherUserId);
      const currentUnreadCount = unreadCounts[chatKey] || 0;

      const updateData = {
        chatId: chatKey,
        unreadCount: currentUnreadCount,
        markedAt: new Date(),
        markedBy: socket.userId,
      };

      socket.emit("chatMarkedAsRead", updateData);
      server.to(otherUserId).emit("chatMarkedAsRead", updateData);

      this.logger.log(
        `✅ Chat marked as read successfully - User: ${socket.userId}, OtherUser: ${otherUserId}, UnreadCount: ${updateData.unreadCount}`
      );
    } catch (error) {
      this.logger.error(
        `❌ Error marking chat as read - User: ${socket.userId}, OtherUser: ${otherUserId}, Error: ${error.message}`,
        error.stack
      );
      socket.emit("error", { message: "Erro ao marcar chat como lido" });
    }
  }

  async markGroupChatAsRead(
    socket: AuthenticatedSocket,
    groupChatId: string,
    server: Server
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    if (!groupChatId || groupChatId.trim().length === 0) {
      socket.emit("error", { message: "ID do grupo é obrigatório" });
      return;
    }

    try {
      this.logger.log(
        `✅ User ${socket.userId} marking group chat ${groupChatId} as read from IP ${socket.handshake.address}`
      );

      await this.chatMessageRepository.markGroupAsRead(
        socket.userId,
        groupChatId
      );

      const unreadCounts =
        await this.chatMessageRepository.getAdvancedUnreadCountsForUser(
          socket.userId
        );
      const groupKey = `group_${groupChatId}`;
      const currentUnreadCount = unreadCounts[groupKey] || 0;

      const updateData = {
        groupChatId,
        unreadCount: currentUnreadCount,
        markedAt: new Date(),
        markedBy: socket.userId,
      };

      socket.emit("groupChatMarkedAsRead", updateData);
      server.to(groupChatId).emit("groupChatMarkedAsRead", updateData);

      this.logger.log(
        `✅ Group chat marked as read successfully - User: ${socket.userId}, GroupChat: ${groupChatId}, UnreadCount: ${updateData.unreadCount}`
      );
    } catch (error) {
      this.logger.error(
        `❌ Error marking group chat as read - User: ${socket.userId}, GroupChat: ${groupChatId}, Error: ${error.message}`,
        error.stack
      );
      socket.emit("error", { message: "Erro ao marcar grupo como lido" });
    }
  }

  async markChatAsReadWhenOpened(
    socket: AuthenticatedSocket,
    otherUserId: string,
    server: Server
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    if (!otherUserId || otherUserId.trim().length === 0) {
      socket.emit("error", { message: "ID do usuário é obrigatório" });
      return;
    }

    try {
      this.logger.log(
        `✅ User ${socket.userId} marking chat as read when opened with ${otherUserId} from IP ${socket.handshake.address}`
      );

      await this.markChatAsReadWhenOpenedUseCase.execute({
        userId: socket.userId,
        otherUserId,
      });

      const unreadCounts =
        await this.chatMessageRepository.getAdvancedUnreadCountsForUser(
          socket.userId
        );
      const chatKey = this.getChatKey(socket.userId, otherUserId);
      const currentUnreadCount = unreadCounts[chatKey] || 0;

      const updateData = {
        chatId: chatKey,
        unreadCount: currentUnreadCount,
        markedAt: new Date(),
        markedBy: socket.userId,
        markedWhenOpened: true,
      };

      socket.emit("chatMarkedAsReadWhenOpened", updateData);
      server.to(otherUserId).emit("chatMarkedAsReadWhenOpened", updateData);

      this.logger.log(
        `✅ Chat marked as read when opened successfully - User: ${socket.userId}, OtherUser: ${otherUserId}, UnreadCount: ${updateData.unreadCount}`
      );
    } catch (error) {
      this.logger.error(
        `❌ Error marking chat as read when opened - User: ${socket.userId}, OtherUser: ${otherUserId}, Error: ${error.message}`,
        error.stack
      );
      socket.emit("error", {
        message: "Erro ao marcar chat como lido quando aberto",
      });
    }
  }

  async markGroupChatAsReadWhenOpened(
    socket: AuthenticatedSocket,
    groupChatId: string,
    server: Server
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    if (!groupChatId || groupChatId.trim().length === 0) {
      socket.emit("error", { message: "ID do grupo é obrigatório" });
      return;
    }

    try {
      this.logger.log(
        `✅ User ${socket.userId} marking group chat ${groupChatId} as read when opened from IP ${socket.handshake.address}`
      );

      await this.markGroupChatAsReadWhenOpenedUseCase.execute({
        userId: socket.userId,
        groupId: groupChatId,
      });

      const unreadCounts =
        await this.chatMessageRepository.getAdvancedUnreadCountsForUser(
          socket.userId
        );
      const groupKey = `group_${groupChatId}`;
      const currentUnreadCount = unreadCounts[groupKey] || 0;

      const updateData = {
        groupChatId,
        unreadCount: currentUnreadCount,
        markedAt: new Date(),
        markedBy: socket.userId,
        markedWhenOpened: true,
      };

      socket.emit("groupChatMarkedAsReadWhenOpened", updateData);
      server
        .to(groupChatId)
        .emit("groupChatMarkedAsReadWhenOpened", updateData);

      this.logger.log(
        `✅ Group chat marked as read when opened successfully - User: ${socket.userId}, GroupChat: ${groupChatId}, UnreadCount: ${updateData.unreadCount}`
      );
    } catch (error) {
      this.logger.error(
        `❌ Error marking group chat as read when opened - User: ${socket.userId}, GroupChat: ${groupChatId}, Error: ${error.message}`,
        error.stack
      );
      socket.emit("error", {
        message: "Erro ao marcar grupo como lido quando aberto",
      });
    }
  }

  // ✅ SERVIÇO DE GERENCIAMENTO DE ROOMS
  async joinGroupChat(
    socket: AuthenticatedSocket,
    groupChatId: string
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    if (!groupChatId || groupChatId.trim().length === 0) {
      socket.emit("error", { message: "ID do grupo é obrigatório" });
      return;
    }

    socket.join(groupChatId);

    this.logger.log(
      `✅ User ${socket.userId} (socket ${socket.id}) joined group chat ${groupChatId} from IP ${socket.handshake.address}`
    );

    socket.emit("groupChatJoined", {
      groupChatId,
      message: "Successfully joined group chat",
    });
  }

  async leaveGroupChat(
    socket: AuthenticatedSocket,
    groupChatId: string
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    if (!groupChatId || groupChatId.trim().length === 0) {
      socket.emit("error", { message: "ID do grupo é obrigatório" });
      return;
    }

    socket.leave(groupChatId);

    this.logger.log(
      `✅ User ${socket.userId} (socket ${socket.id}) left group chat ${groupChatId} from IP ${socket.handshake.address}`
    );

    socket.emit("groupChatLeft", {
      groupChatId,
      message: "Successfully left group chat",
    });
  }

  // ✅ SERVIÇO DE STATUS DE CONEXÃO
  async getConnectionStatus(
    socket: AuthenticatedSocket,
    server: Server
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    try {
      const userRooms = Array.from(socket.rooms);
      const personalRoom = socket.userId;
      const groupRooms = userRooms.filter(
        (room) => room !== socket.id && room !== personalRoom
      );

      const personalSockets = await server.in(personalRoom).fetchSockets();
      const groupStatuses = await Promise.all(
        groupRooms.map(async (groupRoom) => {
          const groupSockets = await server.in(groupRoom).fetchSockets();
          return {
            roomId: groupRoom,
            socketCount: groupSockets.length,
            socketIds: groupSockets.map((s) => s.id),
          };
        })
      );

      const status = {
        userId: socket.userId,
        personalRoom,
        personalSocketCount: personalSockets.length,
        groupRooms: groupStatuses,
        totalRooms: userRooms.length,
      };

      socket.emit("connectionStatus", status);
      this.logger.log(
        `✅ Connection status sent to user ${socket.userId}:`,
        status
      );
    } catch (error) {
      this.logger.error(
        `❌ Error getting connection status for user ${socket.userId}:`,
        error
      );
      socket.emit("error", { message: "Erro ao obter status da conexão" });
    }
  }

  async getRoomsInfo(
    socket: AuthenticatedSocket,
    server: Server
  ): Promise<void> {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return;
    }

    try {
      const allRooms = await server.fetchSockets();
      const roomMap = new Map<string, number>();

      for (const clientSocket of allRooms) {
        const rooms = Array.from(clientSocket.rooms);
        for (const room of rooms) {
          roomMap.set(room, (roomMap.get(room) || 0) + 1);
        }
      }

      const roomsInfo = Array.from(roomMap.entries()).map(
        ([roomId, count]) => ({
          roomId,
          connectedSockets: count,
        })
      );

      this.logger.log(
        `📊 All rooms info: ${JSON.stringify(roomsInfo, null, 2)}`
      );
      socket.emit("roomsInfo", roomsInfo);
    } catch (error) {
      this.logger.error("Error getting rooms info:", error);
      socket.emit("error", { message: "Failed to get rooms info" });
    }
  }

  // ✅ UTILITÁRIOS
  private getChatKey(userId1: string, userId2: string): string {
    const sortedIds = [userId1, userId2].sort();
    return `${sortedIds[0]}_${sortedIds[1]}`;
  }
}
