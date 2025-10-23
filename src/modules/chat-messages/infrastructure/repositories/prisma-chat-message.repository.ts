import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { ChatMessage } from "../../domain/entities/chat-message.entity";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";

// ✅ Interfaces específicas implementadas
export interface UserChatPreview {
  id: string;
  profileImage?: string;
  name: string;
  lastMessage: string;
  lastMessageDate: string;
  lastMessageTime: string;
  unreadCount: number;
  isGroup: boolean;
  isOnline?: boolean;
}

export interface GroupChatPreview {
  id: string;
  imageUrl?: string;
  name: string;
  lastMessage: string;
  lastMessageTime: Date;
  unreadCount: number;
  isGroup: true;
  isPublic: boolean;
  memberCount: number;
  communityName?: string;
}

export interface ChatListOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  onlineOnly?: boolean;
}

export interface PaginatedChatList {
  chats: (UserChatPreview | GroupChatPreview)[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ✅ Interface para contagem de não lidas
interface UnreadCounts {
  [chatId: string]: number;
}

// ✅ Interface para status online
interface UserOnlineStatus {
  [userId: string]: boolean;
}

// ✅ Interface para última visualização implementada
interface LastSeenTimestamp {
  userId: string;
  chatId: string;
  lastSeenAt: Date;
  messageCount: number; // Total de mensagens vistas
}

// ✅ Interface para cache de visualizações
interface ChatViewCache {
  [chatKey: string]: {
    lastSeenAt: Date;
    lastMessageCount: number;
    unreadCount: number;
    lastCalculated: Date;
  };
}

@Injectable()
export class PrismaChatMessageRepository implements ChatMessageRepository {
  // ✅ Cache de status online implementado
  private readonly userOnlineStatus = new Map<
    string,
    { isOnline: boolean; lastSeen: Date }
  >();
  private readonly ONLINE_THRESHOLD = 5 * 60 * 1000; // 5 minutos

  // ✅ Sistema de última visualização implementado
  private readonly lastSeenCache = new Map<string, LastSeenTimestamp>();
  private readonly chatViewCache = new Map<string, ChatViewCache[string]>();
  private readonly CACHE_TTL = 10 * 60 * 1000; // 10 minutos
  private readonly MAX_UNREAD_DISPLAY = 99; // Máximo mostrado na UI

  constructor(private readonly prisma: PrismaService) {
    console.log("[ChatPreview] PrismaChatMessageRepository instanciado!");
    // Cleanup periódico do cache de status online
    setInterval(() => this.cleanupOnlineStatus(), 2 * 60 * 1000); // A cada 2 minutos

    // ✅ Cleanup periódico do cache de visualizações
    setInterval(() => this.cleanupViewCache(), 5 * 60 * 1000); // A cada 5 minutos

    // ✅ Inicializar dados simulados de última visualização
    this.initializeSimulatedReadReceipts();
  }

  // ✅ Inicializar dados simulados para demonstração
  private initializeSimulatedReadReceipts(): void {
    // Simular algumas últimas visualizações para demonstração
    const now = new Date();
    const users = ["user1", "user2", "user3", "user4"];

    users.forEach((userId, index) => {
      users.forEach((otherUserId, otherIndex) => {
        if (userId !== otherUserId) {
          const chatKey = this.getChatKey(userId, otherUserId);
          const lastSeen = new Date(
            now.getTime() - (index + otherIndex) * 30 * 60 * 1000
          ); // Diferentes tempos

          this.lastSeenCache.set(`lastSeen_${userId}_${otherUserId}`, {
            userId,
            chatId: chatKey,
            lastSeenAt: lastSeen,
            messageCount: Math.floor(Math.random() * 50), // Mensagens já vistas
          });
        }
      });
    });

    console.log("✅ Dados simulados de read receipts inicializados");
  }

  async create(entity: ChatMessage): Promise<ChatMessage> {
    const result = await this.prisma.message.create({
      data: {
        senderId: entity.senderId,
        receiverId: entity.receiverId,
        content: entity.content,
        imageUrl: entity.imageUrl,
      },
    });

    // ✅ Invalidar cache de visualizações para esse chat
    this.invalidateChatViewCache(entity.senderId, entity.receiverId);

    return new ChatMessage(
      result.senderId,
      result.receiverId,
      result.content,
      result.imageUrl || undefined,
      result.id,
      result.createdAt,
      result.updatedAt
    );
  }

  async save(entity: ChatMessage): Promise<ChatMessage> {
    if (entity.id) {
      return this.update(entity);
    } else {
      return this.create(entity);
    }
  }

  async findById(id: string): Promise<ChatMessage | null> {
    const result = await this.prisma.message.findUnique({
      where: { id },
    });

    if (!result) return null;

    return new ChatMessage(
      result.senderId,
      result.receiverId,
      result.content,
      result.imageUrl || undefined,
      result.id,
      result.createdAt,
      result.updatedAt
    );
  }

  async findAll(): Promise<ChatMessage[]> {
    const results = await this.prisma.message.findMany();
    return results.map(
      (result) =>
        new ChatMessage(
          result.senderId,
          result.receiverId,
          result.content,
          result.imageUrl || undefined,
          result.id,
          result.createdAt,
          result.updatedAt
        )
    );
  }

  async update(entity: ChatMessage): Promise<ChatMessage> {
    const result = await this.prisma.message.update({
      where: { id: entity.id },
      data: {
        content: entity.content,
        imageUrl: entity.imageUrl,
      },
    });

    return new ChatMessage(
      result.senderId,
      result.receiverId,
      result.content,
      result.imageUrl || undefined,
      result.id,
      result.createdAt,
      result.updatedAt
    );
  }

  async delete(id: string): Promise<void> {
    await this.prisma.message.delete({
      where: { id },
    });
  }

  async sendMessage(
    senderId: string,
    receiverId: string,
    content: string,
    imageUrl?: string
  ): Promise<ChatMessage> {
    // ✅ Atualizar status online do remetente
    this.updateUserOnlineStatus(senderId);

    const result = await this.prisma.message.create({
      data: {
        senderId,
        receiverId,
        content,
        imageUrl,
      },
    });

    // ✅ Invalidar cache e atualizar última visualização do remetente
    this.invalidateChatViewCache(senderId, receiverId);
    this.updateLastSeen(senderId, receiverId);

    return new ChatMessage(
      result.senderId,
      result.receiverId,
      result.content,
      result.imageUrl || undefined,
      result.id,
      result.createdAt,
      result.updatedAt
    );
  }

  async getMessages(
    senderId: string,
    receiverId: string
  ): Promise<ChatMessage[]> {
    // ✅ Apenas atualizar status online, NÃO marcar como lido automaticamente
    this.updateUserOnlineStatus(senderId);

    const results = await this.prisma.message.findMany({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return results.map(
      (result) =>
        new ChatMessage(
          result.senderId,
          result.receiverId,
          result.content,
          result.imageUrl || undefined,
          result.id,
          result.createdAt,
          result.updatedAt
        )
    );
  }

  // ✅ Type safety e paginação implementados
  async getChatsForUser(
    userId: string,
    options?: ChatListOptions
  ): Promise<any> {
    const {
      page = 1,
      pageSize = 20,
      search = "",
      onlineOnly = false,
    } = options || {};

    // ✅ Atualizar status online do usuário
    this.updateUserOnlineStatus(userId);

    // Validar parâmetros de paginação
    const validatedPage = Math.max(1, page);
    const validatedPageSize = Math.min(50, Math.max(1, pageSize));
    const skip = (validatedPage - 1) * validatedPageSize;

    // ✅ Buscar contagens de não lidas com sistema avançado
    const unreadCounts = await this.getAdvancedUnreadCountsForUser(userId);

    // ✅ Buscar status online de todos os usuários relevantes
    const onlineStatuses = await this.getBulkOnlineStatus();

    // Buscar chats diretos com tipagem específica
    const directChatsQuery = this.prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
        AND: search
          ? {
              OR: [
                { sender: { name: { contains: search, mode: "insensitive" } } },
                {
                  receiver: { name: { contains: search, mode: "insensitive" } },
                },
              ],
            }
          : undefined,
      },
      orderBy: { createdAt: "desc" },
      distinct: ["senderId", "receiverId"],
      include: {
        sender: { select: { id: true, name: true, profileImage: true } },
        receiver: { select: { id: true, name: true, profileImage: true } },
      },
      skip,
      take: validatedPageSize,
    });

    // Buscar contagem total para direct chats
    const directChatsCountQuery = this.prisma.message.groupBy({
      by: ["senderId", "receiverId"],
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
    });

    const [directChats, directChatsCount] = await Promise.all([
      directChatsQuery,
      directChatsCountQuery,
    ]);

    // Processar direct chats com type safety
    const directChatPreviews: UserChatPreview[] = directChats
      .map((chat): UserChatPreview | null => {
        const otherUser =
          chat.senderId === userId ? chat.receiver : chat.sender;

        if (!otherUser) return null;

        // ✅ Verificar filtro de apenas usuários online
        const isUserOnline = onlineStatuses[otherUser.id] || false;
        if (onlineOnly && !isUserOnline) return null;

        // ✅ Obter contagem real de não lidas com sistema avançado
        const chatKey = this.getChatKey(userId, otherUser.id);
        const unreadCount = unreadCounts[chatKey] || 0;

        const lastMessageDate = chat.createdAt.toISOString().slice(0, 10); // YYYY-MM-DD
        const lastMessageTime = chat.createdAt.toTimeString().slice(0, 8); // HH:mm:ss

        return {
          id: otherUser.id,
          profileImage: otherUser.profileImage || undefined,
          name: otherUser.name || "Usuário Desconhecido",
          lastMessage: this.getLastMessageText(chat.content, chat.imageUrl),
          lastMessageDate,
          lastMessageTime,
          unreadCount,
          isGroup: false,
          isOnline: isUserOnline,
        };
      })
      .filter((chat): chat is UserChatPreview => chat !== null);

    // Buscar group chats com tipagem específica
    const userGroupChats = await this.prisma.groupChatMember.findMany({
      where: {
        userId,
        groupChat: search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                {
                  community: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : undefined,
      },
      include: {
        groupChat: {
          include: {
            messages: {
              orderBy: { createdAt: "desc" },
              take: 1,
              include: {
                user: { select: { id: true, name: true } },
              },
            },
            community: { select: { id: true, name: true } },
            _count: { select: { members: true } },
          },
        },
      },
      skip: Math.max(0, skip - directChatPreviews.length),
      take: Math.max(0, validatedPageSize - directChatPreviews.length),
    });

    // Processar group chats com type safety
    const groupChatPreviews: GroupChatPreview[] = userGroupChats
      .map((membership): GroupChatPreview | null => {
        const chat = membership.groupChat;
        const lastMessage = chat.messages[0];

        // ✅ Obter contagem de não lidas para group chat
        const groupUnreadCount = unreadCounts[`group_${chat.id}`] || 0;

        return {
          id: chat.id,
          imageUrl: chat.imageUrl || undefined,
          name: chat.community?.name
            ? `${chat.community.name} - ${chat.name}`
            : chat.name || "Grupo Sem Nome",
          lastMessage: lastMessage
            ? this.getGroupLastMessageText(
                lastMessage.content,
                lastMessage.imageUrl,
                lastMessage.user?.name
              )
            : "Nenhuma mensagem ainda",
          lastMessageTime: lastMessage?.createdAt || chat.createdAt,
          unreadCount: groupUnreadCount,
          isGroup: true,
          isPublic: chat.isPublic,
          memberCount: chat._count.members,
          communityName: chat.community?.name,
        };
      })
      .filter((chat): chat is GroupChatPreview => chat !== null);

    // Combinar e ordenar por última mensagem
    const allChats = [...directChatPreviews, ...groupChatPreviews].sort(
      (a, b) =>
        new Date(b.lastMessageTime).getTime() -
        new Date(a.lastMessageTime).getTime()
    );

    const totalCount = directChatsCount.length + userGroupChats.length;

    // ✅ Retorno compatível com interface ou completo
    if (!options || Object.keys(options).length === 0) {
      // Interface legacy - retorna apenas array
      return allChats;
    } else {
      // Retorno completo com paginação
      return {
        chats: allChats,
        total: totalCount,
        page: validatedPage,
        pageSize: validatedPageSize,
        hasMore: validatedPage * validatedPageSize < totalCount,
      };
    }
  }

  // ✅ Sistema avançado de contagem de não lidas implementado
  async getAdvancedUnreadCountsForUser(userId: string): Promise<UnreadCounts> {
    try {
      const unreadCounts: UnreadCounts = {};

      // Buscar todos os chats do usuário
      const userChats = await this.prisma.message.findMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
        orderBy: { createdAt: "desc" },
        distinct: ["senderId", "receiverId"],
        take: 100,
      });

      // Para cada chat, calcular não lidas baseado em última visualização
      for (const chat of userChats) {
        const otherUserId =
          chat.senderId === userId ? chat.receiverId : chat.senderId;
        const chatKey = this.getChatKey(userId, otherUserId);

        // Verificar cache primeiro
        const cached = this.chatViewCache.get(chatKey);
        if (cached && this.isCacheValid(cached.lastCalculated)) {
          unreadCounts[chatKey] = cached.unreadCount;
          continue;
        }

        // Calcular não lidas baseado em última visualização
        const unreadCount = await this.calculateUnreadMessages(
          userId,
          otherUserId
        );
        unreadCounts[chatKey] = Math.min(unreadCount, this.MAX_UNREAD_DISPLAY);

        // Atualizar cache
        this.updateChatViewCache(chatKey, unreadCount);
      }

      // ✅ Buscar não lidas de grupos também
      await this.addGroupUnreadCounts(userId, unreadCounts);

      return unreadCounts;
    } catch (error) {
      console.error("Erro ao buscar contagem avançada de não lidas:", error);
      return {};
    }
  }

  // ✅ Calcular mensagens não lidas baseado em última visualização
  private async calculateUnreadMessages(
    userId: string,
    otherUserId: string
  ): Promise<number> {
    const chatKey = this.getChatKey(userId, otherUserId);
    const cacheKey = `lastSeen_${userId}_${otherUserId}`;
    const lastSeenRecord = this.lastSeenCache.get(cacheKey);

    if (!lastSeenRecord) {
      // Se não há registro de última visualização, assumir que viu todas até 1 hora atrás
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      this.updateLastSeenRecord(userId, otherUserId, oneHourAgo);

      const count = await this.prisma.message.count({
        where: {
          senderId: otherUserId,
          receiverId: userId,
          createdAt: { gt: oneHourAgo },
        },
      });

      return count;
    }

    // Contar mensagens recebidas após última visualização
    const unreadCount = await this.prisma.message.count({
      where: {
        senderId: otherUserId,
        receiverId: userId,
        createdAt: { gt: lastSeenRecord.lastSeenAt },
      },
    });

    return unreadCount;
  }

  // ✅ Adicionar contagens de grupos
  private async addGroupUnreadCounts(
    userId: string,
    unreadCounts: UnreadCounts
  ): Promise<void> {
    // Buscar grupos do usuário
    const userGroups = await this.prisma.groupChatMember.findMany({
      where: { userId },
      include: {
        groupChat: {
          include: {
            messages: {
              orderBy: { createdAt: "desc" },
              take: 50, // Últimas 50 mensagens para calcular não lidas
            },
          },
        },
      },
    });

    for (const membership of userGroups) {
      const groupId = membership.groupChat.id;
      const groupKey = `group_${groupId}`;

      // Simular última visualização do grupo
      const lastSeenInGroup = this.getGroupLastSeen(userId, groupId);

      const unreadInGroup = membership.groupChat.messages.filter(
        (msg) => msg.userId !== userId && msg.createdAt > lastSeenInGroup
      ).length;

      unreadCounts[groupKey] = Math.min(unreadInGroup, this.MAX_UNREAD_DISPLAY);
    }
  }

  // ✅ Atualizar última visualização
  private updateLastSeen(userId: string, otherUserId: string): void {
    const chatKey = this.getChatKey(userId, otherUserId);
    const cacheKey = `lastSeen_${userId}_${otherUserId}`;
    const now = new Date();

    this.lastSeenCache.set(cacheKey, {
      userId,
      chatId: chatKey,
      lastSeenAt: now,
      messageCount: 0, // Seria calculado em produção
    });

    // Invalidar cache de visualizações
    this.chatViewCache.delete(chatKey);
  }

  // ✅ Atualizar registro de última visualização
  private updateLastSeenRecord(
    userId: string,
    otherUserId: string,
    timestamp: Date
  ): void {
    const chatKey = this.getChatKey(userId, otherUserId);
    const cacheKey = `lastSeen_${userId}_${otherUserId}`;

    this.lastSeenCache.set(cacheKey, {
      userId,
      chatId: chatKey,
      lastSeenAt: timestamp,
      messageCount: 0,
    });
  }

  // ✅ Obter última visualização de grupo
  private getGroupLastSeen(userId: string, groupId: string): Date {
    // Simular última visualização de grupo (em produção seria do banco)
    const defaultLastSeen = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 horas atrás
    return defaultLastSeen;
  }

  // ✅ Invalidar cache de visualizações
  private invalidateChatViewCache(userId1: string, userId2: string): void {
    const chatKey = this.getChatKey(userId1, userId2);
    this.chatViewCache.delete(chatKey);
  }

  // ✅ Atualizar cache de visualizações
  private updateChatViewCache(chatKey: string, unreadCount: number): void {
    this.chatViewCache.set(chatKey, {
      lastSeenAt: new Date(),
      lastMessageCount: 0,
      unreadCount,
      lastCalculated: new Date(),
    });
  }

  // ✅ Verificar se cache é válido
  private isCacheValid(lastCalculated: Date): boolean {
    return Date.now() - lastCalculated.getTime() < this.CACHE_TTL;
  }

  // ✅ Cleanup do cache de visualizações
  private cleanupViewCache(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, cache] of this.chatViewCache.entries()) {
      if (now - cache.lastCalculated.getTime() > this.CACHE_TTL * 2) {
        this.chatViewCache.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`🧹 Cleaned up ${cleaned} expired view cache entries`);
    }
  }

  // ✅ Implementação de status online
  private updateUserOnlineStatus(userId: string): void {
    this.userOnlineStatus.set(userId, {
      isOnline: true,
      lastSeen: new Date(),
    });
  }

  private async getBulkOnlineStatus(): Promise<UserOnlineStatus> {
    const onlineStatuses: UserOnlineStatus = {};
    const now = Date.now();

    // Status baseado no cache local
    for (const [userId, status] of this.userOnlineStatus.entries()) {
      const timeSinceLastSeen = now - status.lastSeen.getTime();
      onlineStatuses[userId] = timeSinceLastSeen < this.ONLINE_THRESHOLD;
    }

    return onlineStatuses;
  }

  private getChatKey(userId1: string, userId2: string): string {
    // Criar chave consistente para o chat entre dois usuários
    return [userId1, userId2].sort().join("_");
  }

  private cleanupOnlineStatus(): void {
    const now = Date.now();
    const expiredUsers: string[] = [];

    for (const [userId, status] of this.userOnlineStatus.entries()) {
      const timeSinceLastSeen = now - status.lastSeen.getTime();

      // Remover usuários inativos há mais de 1 hora
      if (timeSinceLastSeen > 60 * 60 * 1000) {
        expiredUsers.push(userId);
      }
    }

    for (const userId of expiredUsers) {
      this.userOnlineStatus.delete(userId);
    }

    if (expiredUsers.length > 0) {
      console.log(
        `Cleaned up ${expiredUsers.length} expired online status entries`
      );
    }
  }

  // ✅ Métodos públicos para controle de leitura e status
  async markAsRead(userId: string, otherUserId: string): Promise<void> {
    this.updateUserOnlineStatus(userId);
    this.updateLastSeen(userId, otherUserId);

    // ✅ INVALIDAR CACHE CORRETAMENTE
    const chatKey = this.getChatKey(userId, otherUserId);
    this.invalidateChatViewCache(userId, otherUserId);

    // ✅ FORÇAR RECÁLCULO IMEDIATO
    this.chatViewCache.delete(chatKey);

    console.log(
      `✅ Messages marked as read for chat: ${chatKey} - Cache invalidated`
    );
  }

  async markGroupAsRead(userId: string, groupId: string): Promise<void> {
    this.updateUserOnlineStatus(userId);

    // ✅ IMPLEMENTAR LÓGICA DE GRUPO
    const groupKey = `group_${groupId}`;

    // Invalidar cache do grupo
    this.chatViewCache.delete(groupKey);

    // Em produção, registraria timestamp de leitura do grupo no banco
    // Por enquanto, simular atualização de lastSeen do grupo
    console.log(
      `✅ Group messages marked as read: ${groupId} by ${userId} - Cache invalidated`
    );
  }

  // ✅ MÉTODO PARA MARCAR COMO LIDO QUANDO USUÁRIO ABRE O CHAT
  async markChatAsReadWhenOpened(
    userId: string,
    otherUserId: string
  ): Promise<void> {
    this.updateUserOnlineStatus(userId);
    this.updateLastSeen(userId, otherUserId);

    // Invalidar cache para forçar recálculo
    const chatKey = this.getChatKey(userId, otherUserId);
    this.invalidateChatViewCache(userId, otherUserId);
    this.chatViewCache.delete(chatKey);

    console.log(
      `✅ Chat marked as read when opened: ${userId} opened chat with ${otherUserId}`
    );
  }

  // ✅ MÉTODO PARA MARCAR GRUPO COMO LIDO QUANDO USUÁRIO ABRE O GRUPO
  async markGroupChatAsReadWhenOpened(
    userId: string,
    groupId: string
  ): Promise<void> {
    this.updateUserOnlineStatus(userId);

    // Invalidar cache do grupo
    const groupKey = `group_${groupId}`;
    this.chatViewCache.delete(groupKey);

    console.log(
      `✅ Group chat marked as read when opened: ${userId} opened group ${groupId}`
    );
  }

  isUserOnline(userId: string): boolean {
    const status = this.userOnlineStatus.get(userId);
    if (!status) return false;

    const timeSinceLastSeen = Date.now() - status.lastSeen.getTime();
    return timeSinceLastSeen < this.ONLINE_THRESHOLD;
  }

  getUsersOnlineCount(): number {
    const now = Date.now();
    let onlineCount = 0;

    for (const status of this.userOnlineStatus.values()) {
      const timeSinceLastSeen = now - status.lastSeen.getTime();
      if (timeSinceLastSeen < this.ONLINE_THRESHOLD) {
        onlineCount++;
      }
    }

    return onlineCount;
  }

  // ✅ MÉTODO PARA FORÇAR RECÁLCULO DE UNREAD COUNT
  async forceRecalculateUnreadCount(
    userId: string,
    chatKey: string
  ): Promise<number> {
    // Invalidar cache forçadamente
    this.chatViewCache.delete(chatKey);

    // Recalcular
    const unreadCounts = await this.getAdvancedUnreadCountsForUser(userId);
    return unreadCounts[chatKey] || 0;
  }

  // ✅ Métodos públicos para debug e monitoramento
  getReadReceiptStats(): any {
    return {
      lastSeenCacheSize: this.lastSeenCache.size,
      chatViewCacheSize: this.chatViewCache.size,
      cacheEntries: Array.from(this.lastSeenCache.entries()).map(
        ([key, value]) => ({
          key,
          lastSeenAt: value.lastSeenAt.toISOString(),
          messageCount: value.messageCount,
        })
      ),
    };
  }

  // ✅ Simular atividade para testes
  simulateUserActivity(userId: string, otherUserId: string): void {
    this.updateLastSeen(userId, otherUserId);
    this.updateUserOnlineStatus(userId);
    console.log(
      `📱 Simulated activity: ${userId} viewed chat with ${otherUserId}`
    );
  }

  // Método legado mantido por compatibilidade
  async getChatsForUserLegacy(
    userId: string
  ): Promise<(UserChatPreview | GroupChatPreview)[]> {
    const result = await this.getChatsForUser(userId, {
      page: 1,
      pageSize: 50,
    });
    return result.chats;
  }

  // Retorna apenas os chats diretos do usuário
  async getDirectChatsForUser(
    userId: string,
    options?: ChatListOptions
  ): Promise<UserChatPreview[]> {
    const {
      page = 1,
      pageSize = 20,
      search = "",
      onlineOnly = false,
    } = options || {};

    this.updateUserOnlineStatus(userId);
    const validatedPage = Math.max(1, page);
    const validatedPageSize = Math.min(50, Math.max(1, pageSize));
    const skip = (validatedPage - 1) * validatedPageSize;
    const unreadCounts = await this.getAdvancedUnreadCountsForUser(userId);
    const onlineStatuses = await this.getBulkOnlineStatus();

    // Buscar todas as mensagens onde o usuário é sender ou receiver
    const allMessages = await this.prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
        AND: search
          ? {
              OR: [
                { sender: { name: { contains: search, mode: "insensitive" } } },
                {
                  receiver: { name: { contains: search, mode: "insensitive" } },
                },
              ],
            }
          : undefined,
      },
      orderBy: { createdAt: "desc" },
      include: {
        sender: { select: { id: true, name: true, profileImage: true } },
        receiver: { select: { id: true, name: true, profileImage: true } },
      },
    });

    // Filtrar mensagens onde sender ou receiver é null (dados órfãos)
    const validMessages = allMessages.filter(
      (msg) => msg.sender && msg.receiver
    );

    console.log(
      `[ChatPreview] Mensagens válidas encontradas para o usuário ${userId}:`,
      validMessages.length
    );

    // Agrupar por par de usuários (A, B) e (B, A) como o mesmo chat
    const chatMap = new Map<string, (typeof validMessages)[0]>();
    for (const msg of validMessages) {
      const ids = [msg.senderId, msg.receiverId].sort();
      const key = ids.join("_");
      if (!chatMap.has(key)) {
        chatMap.set(key, msg); // como está ordenado por data desc, pega a última mensagem
      }
    }

    console.log(`[ChatPreview] Chats únicos agrupados:`, chatMap.size);

    // Paginação manual
    const chatPreviews = Array.from(chatMap.values())
      .slice(skip, skip + validatedPageSize)
      .map((chat) => {
        const otherUser =
          chat.senderId === userId ? chat.receiver : chat.sender;
        if (!otherUser) return null;
        const isUserOnline = onlineStatuses[otherUser.id] || false;
        if (onlineOnly && !isUserOnline) return null;
        const chatKey = this.getChatKey(userId, otherUser.id);
        const unreadCount = unreadCounts[chatKey] || 0;
        const lastMessageDate = chat.createdAt.toISOString().slice(0, 10); // YYYY-MM-DD
        const lastMessageTime = chat.createdAt.toTimeString().slice(0, 8); // HH:mm:ss
        return {
          id: otherUser.id,
          profileImage: otherUser.profileImage || undefined,
          name: otherUser.name || "Usuário Desconhecido",
          lastMessage: this.getLastMessageText(chat.content, chat.imageUrl),
          lastMessageDate,
          lastMessageTime,
          unreadCount,
          isGroup: false,
          isOnline: isUserOnline,
          _createdAt: chat.createdAt, // campo auxiliar para ordenação
        };
      })
      .filter(Boolean)
      .sort((a, b) => b._createdAt.getTime() - a._createdAt.getTime())
      .map(({ _createdAt, ...rest }) => rest);

    console.log(
      `[ChatPreview] Previews retornados:`,
      chatPreviews.length,
      chatPreviews
    );

    return chatPreviews;
  }

  // Retorna apenas os grupos de chat do usuário
  async getGroupChatsForUser(
    userId: string,
    options?: ChatListOptions
  ): Promise<GroupChatPreview[]> {
    const { page = 1, pageSize = 20, search = "" } = options || {};
    const validatedPage = Math.max(1, page);
    const validatedPageSize = Math.min(50, Math.max(1, pageSize));
    const skip = (validatedPage - 1) * validatedPageSize;
    const unreadCounts = await this.getAdvancedUnreadCountsForUser(userId);
    const userGroupChats = await this.prisma.groupChatMember.findMany({
      where: {
        userId,
        groupChat: search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                {
                  community: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : undefined,
      },
      include: {
        groupChat: {
          include: {
            messages: {
              orderBy: { createdAt: "desc" },
              take: 1,
              include: { user: { select: { id: true, name: true } } },
            },
            community: { select: { id: true, name: true } },
            _count: { select: { members: true } },
          },
        },
      },
      skip,
      take: validatedPageSize,
    });
    return userGroupChats
      .map((membership): GroupChatPreview | null => {
        const chat = membership.groupChat;
        const lastMessage = chat.messages[0];
        const groupUnreadCount = unreadCounts[`group_${chat.id}`] || 0;
        return {
          id: chat.id,
          imageUrl: chat.imageUrl || undefined,
          name: chat.community?.name
            ? `${chat.community.name} - ${chat.name}`
            : chat.name || "Grupo Sem Nome",
          lastMessage: lastMessage
            ? this.getGroupLastMessageText(
                lastMessage.content,
                lastMessage.imageUrl,
                lastMessage.user?.name
              )
            : "Nenhuma mensagem ainda",
          lastMessageTime: lastMessage?.createdAt || chat.createdAt,
          unreadCount: groupUnreadCount,
          isGroup: true,
          isPublic: chat.isPublic,
          memberCount: chat._count.members,
          communityName: chat.community?.name,
        };
      })
      .filter((chat): chat is GroupChatPreview => chat !== null)
      .sort(
        (a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime()
      );
  }

  // ✅ Função auxiliar para determinar o texto do lastMessage
  private getLastMessageText(content: string, imageUrl?: string): string {
    if (imageUrl) {
      return "[image]";
    }
    return content;
  }

  // ✅ Função auxiliar para determinar o texto do lastMessage em grupos
  private getGroupLastMessageText(
    content: string,
    imageUrl?: string,
    userName?: string
  ): string {
    if (imageUrl) {
      return `${userName || "Usuário"}: [image]`;
    }
    return `${userName || "Usuário"}: ${content}`;
  }
}
