import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { SendMessageUseCase } from "../../application/use-cases/send-message.use-case";
import { GetMessagesUseCase } from "../../application/use-cases/get-messages.use-case";
import { SendGroupMessageUseCase } from "../../application/use-cases/send-group-message.use-case";
import { GetChatsForUserUseCase } from "../../application/use-cases/get-chats-for-user.use-case";
import { GetGroupChatsForCommunityUseCase } from "../../application/use-cases/get-group-chats-for-community.use-case";
import { GetGroupChatMembersUseCase } from "../../application/use-cases/get-group-chat-members.use-case";
import { GetGroupMessagesUseCase } from "../../application/use-cases/get-group-messages.use-case";
import { AddGroupChatMemberUseCase } from "../../application/use-cases/add-group-chat-member.use-case";
import { RemoveGroupChatMemberUseCase } from "../../application/use-cases/remove-group-chat-member.use-case";
import { UpdateGroupChatMemberRoleUseCase } from "../../application/use-cases/update-group-chat-member-role.use-case";
import { DirectMessageService } from "../../application/services/direct-message.service";
import { ChatOverviewService } from "../../application/services/chat-overview.service";
import { MarkChatAsReadService } from "../../application/services/mark-chat-as-read.service";
import type { CreateGroupMessageDto } from "../dtos/create-group-message.dto";
import type { AddGroupChatMemberDto } from "../dtos/add-group-chat-member.dto";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import { Logger } from "@nestjs/common";
import { ChatWebSocketService } from "../../infrastructure/services/chat-websocket.service";
import { ChatAuthenticationService } from "../../infrastructure/services/chat-authentication.service";
import { AuthenticatedSocket } from "../../infrastructure/interfaces/authenticated-socket.interface";

// CORS restritivo para WebSocket baseado no ambiente
const allowedOrigins =
  process.env.NODE_ENV === "production"
    ? process.env.ALLOWED_ORIGINS?.split(",") || [
        "https://arcade-lunar.vercel.app",
      ]
    : [
        "http://localhost:3000",
        "http://localhost:8081",
        "http://192.168.1.0/24",
      ];

@WebSocketGateway({
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  },
  namespace: "/chat",
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    // 📨 Direct Message Services
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly getMessagesUseCase: GetMessagesUseCase,
    private readonly directMessageService: DirectMessageService,
    private readonly chatOverviewService: ChatOverviewService,
    private readonly markChatAsReadService: MarkChatAsReadService,

    // 👥 Group Chat Services (Simple + Community)
    private readonly sendGroupMessageUseCase: SendGroupMessageUseCase,
    private readonly getChatsForUserUseCase: GetChatsForUserUseCase,
    private readonly getGroupMessagesUseCase: GetGroupMessagesUseCase,
    private readonly getGroupChatMembersUseCase: GetGroupChatMembersUseCase,
    private readonly addGroupChatMemberUseCase: AddGroupChatMemberUseCase,
    private readonly removeGroupChatMemberUseCase: RemoveGroupChatMemberUseCase,
    private readonly updateGroupChatMemberRoleUseCase: UpdateGroupChatMemberRoleUseCase,

    // 🏘️ Community-Specific Services
    private readonly getGroupChatsForCommunityUseCase: GetGroupChatsForCommunityUseCase,

    // 🔧 Infrastructure Services
    private readonly chatWebSocketService: ChatWebSocketService,
    private readonly chatAuthenticationService: ChatAuthenticationService
  ) {}

  // ==========================================
  // 🔌 CONEXÃO E AUTENTICAÇÃO
  // ==========================================

  async handleConnection(socket: AuthenticatedSocket): Promise<void> {
    await this.chatAuthenticationService.authenticateSocket(socket);
  }

  handleDisconnect(socket: AuthenticatedSocket): void {
    this.chatAuthenticationService.handleDisconnect(socket);
  }

  // ==========================================
  // 💬 1️⃣ CHAT DIRETO (Direct Messages 1:1)
  // ==========================================
  // Usado para: Conversas privadas entre dois usuários
  // Exemplo: WhatsApp DM, Instagram DM, Twitter DM

  /**
   * Envia mensagem direta de um usuário para outro
   * @event sendDirectMessage
   * @payload { senderId, receiverId, content }
   */
  @SubscribeMessage("sendDirectMessage")
  async handleSendDirectMessage(
    @MessageBody()
    {
      senderId,
      receiverId,
      content,
    }: { senderId: string; receiverId: string; content: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    // Rate limiting check
    if (!this.chatAuthenticationService.checkMessageRateLimit(socket.userId!)) {
      socket.emit("error", {
        message:
          "Muitas mensagens enviadas. Aguarde antes de enviar novamente.",
      });
      return;
    }

    // Content validation
    if (!content || content.trim().length === 0) {
      socket.emit("error", {
        message: "Conteúdo da mensagem não pode estar vazio",
      });
      return;
    }

    if (content.length > 2000) {
      socket.emit("error", {
        message: "Mensagem muito longa. Máximo 2000 caracteres.",
      });
      return;
    }

    try {
      // Verificar se o usuário autenticado é o mesmo que está enviando a mensagem
      if (socket.userId !== senderId) {
        socket.emit("error", {
          message: "Not authorized to send message as this user",
        });
        return;
      }

      const result = await this.directMessageService.execute({
        senderId,
        receiverId,
        content: content.trim(),
      });

      this.logger.log(
        `📨 [DIRECT] Sending message: ${senderId} → ${receiverId} | Content: "${content.substring(0, 50)}${content.length > 50 ? "..." : ""}" | UnreadCount: ${result.unreadCount}`
      );

      // Emitir para ambos os usuários
      const messageData = {
        ...result.message,
        unreadCount: result.unreadCount,
        chatType: "direct",
      };

      this.server.to(receiverId).emit("receiveMessage", messageData);
      this.server.to(senderId).emit("newMessage", messageData);

      // Atualizar contador de não lidas
      this.server.to(receiverId).emit("unreadCountUpdated", {
        chatId: senderId,
        chatType: "direct",
        unreadCount: result.unreadCount,
      });

      this.logger.log(
        `✅ [DIRECT] Message sent: ${senderId} → ${receiverId}`
      );

      // Verificar conexões
      const receiverSockets = await this.server.in(receiverId).fetchSockets();
      const senderSockets = await this.server.in(senderId).fetchSockets();

      this.logger.log(
        `📊 [DIRECT] Connection status: Receiver ${receiverId} has ${receiverSockets.length} socket(s), Sender ${senderId} has ${senderSockets.length} socket(s)`
      );
    } catch (error) {
      this.logger.error("[DIRECT] Error sending message:", error);
      socket.emit("error", { message: "Failed to send message" });
    }
  }

  /**
   * Busca mensagens de uma conversa direta
   * @event getMessages
   * @payload { senderId, receiverId }
   */
  @SubscribeMessage("getMessages")
  async handleGetMessages(
    @MessageBody()
    { senderId, receiverId }: { senderId: string; receiverId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      // Verificar se o usuário autenticado tem permissão para ver essas mensagens
      if (socket.userId !== senderId && socket.userId !== receiverId) {
        socket.emit("error", {
          message: "Not authorized to view these messages",
        });
        return;
      }

      const result = await this.getMessagesUseCase.execute({
        senderId,
        receiverId,
      });

      socket.emit("receiveMessages", result.messages);
    } catch (error) {
      this.logger.error("[DIRECT] Error getting messages:", error);
      socket.emit("error", { message: "Failed to get messages" });
    }
  }

  /**
   * Lista todas as conversas diretas do usuário
   * @event getDirectChatsOverview
   * @payload { userId }
   */
  @SubscribeMessage("getDirectChatsOverview")
  async handleGetDirectChatsOverview(
    @MessageBody() data: { userId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      // Verificar se o usuário autenticado está solicitando seus próprios chats
      if (socket.userId !== data.userId) {
        socket.emit("error", {
          message: "Not authorized to view chats of other users",
        });
        return;
      }

      const result = await this.chatOverviewService.execute(data.userId);

      socket.emit("receiveChats", result);
    } catch (error) {
      this.logger.error("[DIRECT] Error getting chats:", error);
      socket.emit("error", { message: "Failed to get chats" });
    }
  }

  /**
   * Marca uma conversa direta como lida
   * @event markDirectChatAsRead
   * @payload { otherUserId }
   */
  @SubscribeMessage("markDirectChatAsRead")
  async handleMarkDirectChatAsRead(
    @MessageBody() data: { otherUserId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      await this.markChatAsReadService.execute({
        userId: socket.userId!,
        otherUserId: data.otherUserId,
      });

      this.logger.log(
        `🚀 [DIRECT] Chat marked as read: ${socket.userId} ← ${data.otherUserId}`
      );

      // Emitir atualização de contador
      socket.emit("unreadCountUpdated", {
        chatId: data.otherUserId,
        chatType: "direct",
        unreadCount: 0,
      });

      // Emitir confirmação
      socket.emit("chatMarkedAsRead", {
        chatId: data.otherUserId,
        chatType: "direct",
      });
    } catch (error) {
      this.logger.error("[DIRECT] Error marking chat as read:", error);
      socket.emit("error", { message: "Failed to mark chat as read" });
    }
  }

  /**
   * Marca chat como lido quando o usuário abre a conversa
   * @event markChatAsReadWhenOpened
   * @payload { otherUserId }
   */
  @SubscribeMessage("markChatAsReadWhenOpened")
  async handleMarkChatAsReadWhenOpened(
    @MessageBody() data: { otherUserId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    await this.chatWebSocketService.markChatAsReadWhenOpened(
      socket,
      data.otherUserId,
      this.server
    );
  }

  // ==========================================
  // 👥 2️⃣ GRUPO SIMPLES + 3️⃣ GRUPO DE COMUNIDADE
  // ==========================================
  // 2️⃣ Grupo Simples: Criado por qualquer usuário, independente
  // 3️⃣ Grupo Comunidade: Vinculado a uma comunidade específica
  //
  // Funcionalidades compartilhadas:
  // - Enviar mensagens
  // - Listar mensagens
  // - Gerenciar membros
  // - Roles (Admin, Moderator, Member)

  /**
   * Entrar em um grupo (adiciona socket à room do grupo)
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event joinGroupChat
   * @payload { groupChatId }
   */
  @SubscribeMessage("joinGroupChat")
  handleJoinGroupChat(
    @MessageBody() data: { groupChatId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): void {
    this.chatWebSocketService.joinGroupChat(socket, data.groupChatId);
    this.logger.log(
      `👥 [GROUP] User ${socket.userId} joined group ${data.groupChatId}`
    );
  }

  /**
   * Sair de um grupo (remove socket da room do grupo)
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event leaveGroupChat
   * @payload { groupChatId }
   */
  @SubscribeMessage("leaveGroupChat")
  handleLeaveGroupChat(
    @MessageBody() data: { groupChatId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): void {
    this.chatWebSocketService.leaveGroupChat(socket, data.groupChatId);
    this.logger.log(
      `👥 [GROUP] User ${socket.userId} left group ${data.groupChatId}`
    );
  }

  /**
   * Envia mensagem em um grupo
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event sendGroupMessage
   * @payload { userId, groupChatId, groupMessageDto }
   */
  @SubscribeMessage("sendGroupMessage")
  async handleSendGroupMessage(
    @MessageBody()
    {
      senderId,
      groupChatId,
      groupMessageDto,
    }: {
      senderId: string;
      groupChatId: string;
      groupMessageDto: CreateGroupMessageDto;
    },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    // Rate limiting check
    if (!this.chatAuthenticationService.checkMessageRateLimit(socket.userId!)) {
      socket.emit("error", {
        message:
          "Muitas mensagens enviadas. Aguarde antes de enviar novamente.",
      });
      return;
    }

    // Content validation
    if (
      !groupMessageDto.content ||
      groupMessageDto.content.trim().length === 0
    ) {
      socket.emit("error", {
        message: "Conteúdo da mensagem não pode estar vazio",
      });
      return;
    }

    if (groupMessageDto.content.length > 2000) {
      socket.emit("error", {
        message: "Mensagem muito longa. Máximo 2000 caracteres.",
      });
      return;
    }

    try {
      // Verificar se o usuário autenticado é o mesmo que está enviando a mensagem
      if (socket.userId !== senderId) {
        socket.emit("error", {
          message: "Not authorized to send message as this user",
        });
        return;
      }

      const result = await this.sendGroupMessageUseCase.execute({
        senderId,
        groupChatId,
        content: groupMessageDto.content.trim(),
        imageUrl: groupMessageDto.imageUrl,
      });

      this.logger.log(
        `📨 [GROUP] Sending message: User ${senderId} → Group ${groupChatId} | Content: "${groupMessageDto.content.substring(0, 50)}${groupMessageDto.content.length > 50 ? "..." : ""}"`
      );

      // Emitir para toda a sala do grupo
      this.server.to(groupChatId).emit("receiveGroupMessage", result.message);

      this.logger.log(
        `✅ [GROUP] Message sent: User ${senderId} → Group ${groupChatId}`
      );

      // Verificar se os membros estão conectados
      const groupSockets = await this.server.in(groupChatId).fetchSockets();
      this.logger.log(
        `📊 [GROUP] Connection status: Group ${groupChatId} has ${groupSockets.length} connected member(s)`
      );
    } catch (error) {
      this.logger.error("[GROUP] Error sending group message:", error);
      socket.emit("error", { message: "Failed to send group message" });
    }
  }

  /**
   * Busca mensagens de um grupo
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event getGroupMessages
   * @payload { groupChatId }
   */
  @SubscribeMessage("getGroupMessages")
  async handleGetGroupMessages(
    @MessageBody() data: { groupChatId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      const result = await this.getGroupMessagesUseCase.execute({
        groupChatId: data.groupChatId,
        userId: socket.userId!,
      });

      socket.emit("receiveGroupMessages", result.messages);
    } catch (error) {
      this.logger.error("[GROUP] Error getting group messages:", error);
      socket.emit("error", { message: "Failed to get group messages" });
    }
  }

  /**
   * Lista membros de um grupo
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event getGroupChatMembers
   * @payload { groupChatId }
   */
  @SubscribeMessage("getGroupChatMembers")
  async handleGetGroupChatMembers(
    @MessageBody() data: { groupChatId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      const result = await this.getGroupChatMembersUseCase.execute({
        groupChatId: data.groupChatId,
      });

      socket.emit("receiveGroupChatMembers", result.members);
    } catch (error) {
      this.logger.error("[GROUP] Error getting group chat members:", error);
      socket.emit("error", { message: "Failed to get group chat members" });
    }
  }

  /**
   * Adiciona membro a um grupo (requer permissão de admin)
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event addGroupChatMember
   * @payload { groupChatId, addMemberDto, adminUserId }
   */
  @SubscribeMessage("addGroupChatMember")
  async handleAddGroupChatMember(
    @MessageBody()
    {
      groupChatId,
      addMemberDto,
      adminUserId,
    }: {
      groupChatId: string;
      addMemberDto: AddGroupChatMemberDto;
      adminUserId: string;
    },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      const result = await this.addGroupChatMemberUseCase.execute({
        groupChatId,
        userId: addMemberDto.userId,
        adminUserId,
        role: addMemberDto.role as CommunityRole,
      });

      this.server.to(groupChatId).emit("groupChatMemberAdded", result.member);
      socket.emit("memberAddedSuccess", result);

      this.logger.log(
        `👥 [GROUP] Member added: User ${addMemberDto.userId} → Group ${groupChatId} (by ${adminUserId})`
      );
    } catch (error) {
      this.logger.error("[GROUP] Error adding group chat member:", error);
      socket.emit("error", { message: "Failed to add group chat member" });
    }
  }

  /**
   * Remove membro de um grupo (requer permissão de admin)
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event removeGroupChatMember
   * @payload { groupChatId, userId, adminUserId }
   */
  @SubscribeMessage("removeGroupChatMember")
  async handleRemoveGroupChatMember(
    @MessageBody()
    {
      groupChatId,
      userId,
      adminUserId,
    }: {
      groupChatId: string;
      userId: string;
      adminUserId: string;
    },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      const result = await this.removeGroupChatMemberUseCase.execute({
        groupChatId,
        userId,
        adminUserId,
      });

      this.server.to(groupChatId).emit("groupChatMemberRemoved", { userId });
      socket.emit("memberRemovedSuccess", result);

      this.logger.log(
        `👥 [GROUP] Member removed: User ${userId} from Group ${groupChatId} (by ${adminUserId})`
      );
    } catch (error) {
      this.logger.error("[GROUP] Error removing group chat member:", error);
      socket.emit("error", { message: "Failed to remove group chat member" });
    }
  }

  /**
   * Atualiza role de um membro (admin, moderator, member)
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event updateGroupChatMemberRole
   * @payload { groupChatId, userId, role, adminUserId }
   */
  @SubscribeMessage("updateGroupChatMemberRole")
  async handleUpdateGroupChatMemberRole(
    @MessageBody()
    {
      groupChatId,
      userId,
      role,
      adminUserId,
    }: {
      groupChatId: string;
      userId: string;
      role: CommunityRole;
      adminUserId: string;
    },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      const result = await this.updateGroupChatMemberRoleUseCase.execute({
        groupChatId,
        userId,
        newRole: role,
        adminUserId,
      });

      this.server
        .to(groupChatId)
        .emit("groupChatMemberRoleUpdated", result.member);
      socket.emit("memberRoleUpdatedSuccess", result);

      this.logger.log(
        `👥 [GROUP] Role updated: User ${userId} in Group ${groupChatId} → ${role} (by ${adminUserId})`
      );
    } catch (error) {
      this.logger.error("[GROUP] Error updating group chat member role:", error);
      socket.emit("error", {
        message: "Failed to update group chat member role",
      });
    }
  }

  /**
   * Marca grupo como lido
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event markGroupChatAsRead
   * @payload { groupChatId }
   */
  @SubscribeMessage("markGroupChatAsRead")
  async handleMarkGroupChatAsRead(
    @MessageBody() data: { groupChatId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    await this.chatWebSocketService.markGroupChatAsRead(
      socket,
      data.groupChatId,
      this.server
    );
  }

  /**
   * Marca grupo como lido quando abre o chat
   * Funciona para: Grupo Simples + Grupo de Comunidade
   * @event markGroupChatAsReadWhenOpened
   * @payload { groupChatId }
   */
  @SubscribeMessage("markGroupChatAsReadWhenOpened")
  async handleMarkGroupChatAsReadWhenOpened(
    @MessageBody() data: { groupChatId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    await this.chatWebSocketService.markGroupChatAsReadWhenOpened(
      socket,
      data.groupChatId,
      this.server
    );
  }

  // ==========================================
  // 🏘️ 3️⃣ ESPECÍFICO DE COMUNIDADE
  // ==========================================
  // Funcionalidades exclusivas para grupos vinculados a comunidades

  /**
   * Lista todos os grupos de uma comunidade específica
   * EXCLUSIVO para: Grupo de Comunidade
   * @event getGroupChatsForCommunity
   * @payload { communityId }
   */
  @SubscribeMessage("getGroupChatsForCommunity")
  async handleGetGroupChatsForCommunity(
    @MessageBody() data: { communityId: string },
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    if (!this.chatAuthenticationService.requireAuth(socket)) return;

    try {
      const result = await this.getGroupChatsForCommunityUseCase.execute({
        communityId: data.communityId,
      });

      socket.emit("receiveGroupChatsForCommunity", result.groupChats);

      this.logger.log(
        `🏘️ [COMMUNITY] Listed ${result.groupChats.length} groups for community ${data.communityId}`
      );
    } catch (error) {
      this.logger.error("[COMMUNITY] Error getting group chats for community:", error);
      socket.emit("error", {
        message: "Failed to get group chats for community",
      });
    }
  }

  // ==========================================
  // 🔧 UTILITÁRIOS E DEBUG
  // ==========================================

  /**
   * Verifica status de conexão do usuário
   * @event getConnectionStatus
   */
  @SubscribeMessage("getConnectionStatus")
  async handleGetConnectionStatus(
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    await this.chatWebSocketService.getConnectionStatus(socket, this.server);
  }

  /**
   * Verifica informações das rooms disponíveis
   * @event getRoomsInfo
   */
  @SubscribeMessage("getRoomsInfo")
  async handleGetRoomsInfo(
    @ConnectedSocket() socket: AuthenticatedSocket
  ): Promise<void> {
    await this.chatWebSocketService.getRoomsInfo(socket, this.server);
  }
}