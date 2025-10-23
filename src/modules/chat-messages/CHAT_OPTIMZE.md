# 🎯 **Guia de Otimização - Chats Diretos (NestJS + Prisma)**

## **STEP 1: Otimizar Schema Prisma**

### **1.1 Schema Otimizado para Performance**
```prisma
// schema.prisma
model ChatMessage {
  id          String   @id @default(cuid())
  senderId    String
  receiverId  String
  content     String?
  imageUrl    String?
  isRead      Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  sender   User @relation("SentMessages", fields: [senderId], references: [id])
  receiver User @relation("ReceivedMessages", fields: [receiverId], references: [id])

  // Índices otimizados
  @@index([senderId, receiverId, createdAt(sort: Desc)], name: "idx_messages_conversation")
  @@index([receiverId, isRead, createdAt(sort: Desc)], name: "idx_messages_unread")
  @@index([senderId, createdAt(sort: Desc)], name: "idx_messages_sender")
  @@index([receiverId, createdAt(sort: Desc)], name: "idx_messages_receiver")
  @@map("chat_messages")
}

model ChatUnreadCounter {
  userId        String
  otherUserId   String
  unreadCount   Int      @default(0)
  lastMessageAt DateTime?

  user      User @relation("UserUnreadCounters", fields: [userId], references: [id])
  otherUser User @relation("OtherUserUnreadCounters", fields: [otherUserId], references: [id])

  @@id([userId, otherUserId])
  @@index([userId, unreadCount], name: "idx_unread_user_count")
  @@index([userId, lastMessageAt(sort: Desc)], name: "idx_unread_last_message")
  @@map("chat_unread_counters")
}

model User {
  id           String  @id @default(cuid())
  name         String
  username     String  @unique
  profileImage String?
  
  sentMessages     ChatMessage[]        @relation("SentMessages")
  receivedMessages ChatMessage[]        @relation("ReceivedMessages")
  unreadCounters   ChatUnreadCounter[]  @relation("UserUnreadCounters")
  otherUnreadCounters ChatUnreadCounter[] @relation("OtherUserUnreadCounters")

  @@index([username], name: "idx_user_username")
  @@map("users")
}
```

### **1.2 Migration**
```bash
npx prisma migrate dev --name add_chat_unread_counters
npx prisma generate
```

---

## **STEP 2: Service de Overview Otimizado**

### **2.1 Direct Chat Service com Prisma**
```typescript
// services/direct-chat.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class DirectChatService {
  constructor(private prisma: PrismaService) {}

  async getDirectChatOverview(userId: string) {
    // Query RAW otimizada para melhor performance
    const result = await this.prisma.$queryRaw`
      WITH conversation_users AS (
        SELECT DISTINCT
          CASE 
            WHEN sender_id = ${userId} THEN receiver_id 
            ELSE sender_id 
          END as other_user_id
        FROM chat_messages 
        WHERE sender_id = ${userId} OR receiver_id = ${userId}
      ),
      latest_messages AS (
        SELECT DISTINCT ON (
          CASE 
            WHEN sender_id = ${userId} THEN receiver_id 
            ELSE sender_id 
          END
        )
          CASE 
            WHEN sender_id = ${userId} THEN receiver_id 
            ELSE sender_id 
          END as other_user_id,
          content as last_message_content,
          image_url as last_message_image,
          created_at as last_message_at,
          sender_id as last_sender_id
        FROM chat_messages 
        WHERE sender_id = ${userId} OR receiver_id = ${userId}
        ORDER BY 
          CASE 
            WHEN sender_id = ${userId} THEN receiver_id 
            ELSE sender_id 
          END,
          created_at DESC
      ),
      unread_counts AS (
        SELECT 
          sender_id as other_user_id,
          COUNT(*)::integer as unread_count
        FROM chat_messages 
        WHERE receiver_id = ${userId} AND is_read = false
        GROUP BY sender_id
      )
      SELECT 
        u.id,
        u.name,
        u.username,
        u.profile_image,
        lm.last_message_content,
        lm.last_message_image,
        lm.last_message_at,
        lm.last_sender_id,
        COALESCE(uc.unread_count, 0)::integer as unread_count
      FROM users u
      INNER JOIN conversation_users cu ON u.id = cu.other_user_id
      LEFT JOIN latest_messages lm ON u.id = lm.other_user_id
      LEFT JOIN unread_counts uc ON u.id = uc.other_user_id
      ORDER BY lm.last_message_at DESC NULLS LAST
    `;

    return result;
  }

  async getMessages(userId: string, otherUserId: string, page = 1, limit = 50) {
    const messages = await this.prisma.chatMessage.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId }
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
      select: {
        id: true,
        content: true,
        imageUrl: true,
        senderId: true,
        receiverId: true,
        createdAt: true,
        sender: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    return {
      messages: messages.reverse(), // Reverter para ordem cronológica
      hasMore: messages.length === limit
    };
  }
}
```

---

## **STEP 3: Service de Contadores com Prisma**

### **3.1 Unread Counter Service**
```typescript
// services/unread-counter.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class UnreadCounterService {
  constructor(private prisma: PrismaService) {}

  async incrementCounter(receiverId: string, senderId: string): Promise<number> {
    // Usar upsert para incrementar ou criar contador
    const counter = await this.prisma.chatUnreadCounter.upsert({
      where: {
        userId_otherUserId: {
          userId: receiverId,
          otherUserId: senderId
        }
      },
      update: {
        unreadCount: { increment: 1 },
        lastMessageAt: new Date()
      },
      create: {
        userId: receiverId,
        otherUserId: senderId,
        unreadCount: 1,
        lastMessageAt: new Date()
      }
    });

    return counter.unreadCount;
  }

  async resetCounter(userId: string, otherUserId: string): Promise<void> {
    await this.prisma.chatUnreadCounter.upsert({
      where: {
        userId_otherUserId: {
          userId,
          otherUserId
        }
      },
      update: {
        unreadCount: 0
      },
      create: {
        userId,
        otherUserId,
        unreadCount: 0
      }
    });
  }

  async getUnreadCount(userId: string, otherUserId: string): Promise<number> {
    const counter = await this.prisma.chatUnreadCounter.findUnique({
      where: {
        userId_otherUserId: {
          userId,
          otherUserId
        }
      }
    });

    return counter?.unreadCount || 0;
  }

  async getAllUnreadCounts(userId: string) {
    return this.prisma.chatUnreadCounter.findMany({
      where: { userId },
      include: {
        otherUser: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });
  }
}
```

---

## **STEP 4: Message Service Otimizado**

### **4.1 Message Service com Transações**
```typescript
// services/message.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class MessageService {
  constructor(
    private prisma: PrismaService,
    private unreadService: UnreadCounterService,
  ) {}

  async sendMessage(
    senderId: string,
    receiverId: string,
    content?: string,
    imageUrl?: string
  ) {
    // Usar transação para garantir consistência
    return this.prisma.$transaction(async (tx) => {
      // 1. Criar mensagem
      const message = await tx.chatMessage.create({
        data: {
          senderId,
          receiverId,
          content,
          imageUrl,
          isRead: false
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              profileImage: true
            }
          }
        }
      });

      // 2. Incrementar contador (fora da transação para performance)
      setImmediate(async () => {
        await this.unreadService.incrementCounter(receiverId, senderId);
      });

      return message;
    });
  }

  async markMessagesAsRead(userId: string, otherUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Marcar mensagens como lidas
      await tx.chatMessage.updateMany({
        where: {
          senderId: otherUserId,
          receiverId: userId,
          isRead: false
        },
        data: {
          isRead: true
        }
      });

      // 2. Resetar contador
      await this.unreadService.resetCounter(userId, otherUserId);
    });
  }
}
```

---

## **STEP 5: Cache Service com Redis**

### **5.1 Cache Service**
```typescript
// services/cache.service.ts
import { Injectable, Inject } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class CacheService {
  constructor(@Inject('REDIS') private redis: Redis) {}

  // Cache de overview de chats
  async getChatOverview(userId: string) {
    const key = `chat:overview:${userId}`;
    const cached = await this.redis.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async setChatOverview(userId: string, data: any, ttl = 300) {
    const key = `chat:overview:${userId}`;
    await this.redis.setex(key, ttl, JSON.stringify(data));
  }

  async invalidateChatOverview(userId: string) {
    const key = `chat:overview:${userId}`;
    await this.redis.del(key);
  }

  // Cache de mensagens
  async getMessages(userId: string, otherUserId: string, page: number) {
    const key = `messages:${userId}:${otherUserId}:${page}`;
    const cached = await this.redis.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async setMessages(userId: string, otherUserId: string, page: number, data: any) {
    const key = `messages:${userId}:${otherUserId}:${page}`;
    await this.redis.setex(key, 180, JSON.stringify(data)); // 3 min TTL
  }

  async invalidateMessages(userId: string, otherUserId: string) {
    const pattern = `messages:${userId}:${otherUserId}:*`;
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }

    // Invalidar também o lado oposto
    const pattern2 = `messages:${otherUserId}:${userId}:*`;
    const keys2 = await this.redis.keys(pattern2);
    if (keys2.length > 0) {
      await this.redis.del(...keys2);
    }
  }

  // Cache de contadores
  async getUnreadCount(userId: string, otherUserId: string) {
    const key = `unread:${userId}:${otherUserId}`;
    const count = await this.redis.get(key);
    return count ? parseInt(count) : null;
  }

  async setUnreadCount(userId: string, otherUserId: string, count: number) {
    const key = `unread:${userId}:${otherUserId}`;
    await this.redis.set(key, count.toString());
  }
}
```

### **5.2 Integrar Cache no Direct Chat Service**
```typescript
// Atualizar direct-chat.service.ts
async getDirectChatOverview(userId: string) {
  // Tentar cache primeiro
  let overview = await this.cacheService.getChatOverview(userId);
  
  if (!overview) {
    // Buscar no banco com Prisma
    overview = await this.prisma.$queryRaw`/* query do step 2.1 */`;
    
    // Salvar no cache
    await this.cacheService.setChatOverview(userId, overview);
  }
  
  return overview;
}

async getMessages(userId: string, otherUserId: string, page = 1, limit = 50) {
  // Tentar cache primeiro
  let result = await this.cacheService.getMessages(userId, otherUserId, page);
  
  if (!result) {
    // Buscar no Prisma
    result = await this.prisma.chatMessage.findMany({
      /* query do step 2.1 */
    });
    
    // Salvar no cache
    await this.cacheService.setMessages(userId, otherUserId, page, result);
  }
  
  return result;
}
```

---

## **STEP 6: WebSocket Service Otimizado**

### **6.1 Direct Chat WebSocket Service**
```typescript
// services/direct-chat-websocket.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { MessageService } from './message.service';
import { CacheService } from './cache.service';
import { AuthenticatedSocket } from '../interfaces/authenticated-socket.interface';

@Injectable()
export class DirectChatWebSocketService {
  private logger = new Logger('DirectChatWS');

  constructor(
    private messageService: MessageService,
    private cacheService: CacheService,
  ) {}

  async sendMessage(
    socket: AuthenticatedSocket,
    senderId: string,
    receiverId: string,
    content?: string,
    imageUrl?: string
  ) {
    try {
      // Validação
      if (!content && !imageUrl) {
        socket.emit('error', { message: 'Mensagem deve conter texto ou imagem' });
        return;
      }

      // Salvar mensagem
      const message = await this.messageService.sendMessage(
        senderId,
        receiverId,
        content,
        imageUrl
      );

      // Buscar contador atualizado
      const unreadCount = await this.unreadService.getUnreadCount(receiverId, senderId);

      // Dados para emitir
      const messageData = {
        chatId: senderId, // Para o receptor, o chat é identificado pelo sender
        chatType: 'direct',
        message,
        unreadCount
      };

      // Emitir para destinatário
      socket.to(receiverId).emit('newMessage', messageData);

      // Confirmação para remetente
      socket.emit('messageConfirmed', { 
        messageId: message.id,
        tempId: socket.tempMessageId // Se frontend usar IDs temporários
      });

      // Invalidar cache assíncrono
      setImmediate(async () => {
        await this.cacheService.invalidateChatOverview(senderId);
        await this.cacheService.invalidateChatOverview(receiverId);
        await this.cacheService.invalidateMessages(senderId, receiverId);
      });

      this.logger.log(`Message sent: ${senderId} → ${receiverId}`);

    } catch (error) {
      this.logger.error(`Error sending message: ${error.message}`);
      socket.emit('error', { message: 'Falha ao enviar mensagem' });
    }
  }

  async markAsRead(
    socket: AuthenticatedSocket,
    userId: string,
    otherUserId: string
  ) {
    try {
      // Marcar como lidas
      await this.messageService.markMessagesAsRead(userId, otherUserId);

      // Emitir atualização
      socket.emit('unreadCountUpdated', {
        chatId: otherUserId,
        chatType: 'direct',
        unreadCount: 0
      });

      // Invalidar cache assíncrono
      setImmediate(async () => {
        await this.cacheService.invalidateChatOverview(userId);
      });

      this.logger.log(`Messages marked as read: ${userId} ← ${otherUserId}`);

    } catch (error) {
      this.logger.error(`Error marking as read: ${error.message}`);
      socket.emit('error', { message: 'Falha ao marcar como lido' });
    }
  }
}
```

---

## **STEP 7: Controller Otimizado**

### **7.1 Direct Chat Controller**
```typescript
// controllers/direct-chat.controller.ts
import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { DirectChatService } from '../services/direct-chat.service';
import { MessageService } from '../services/message.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { GetUser } from '../decorators/get-user.decorator';
import { User } from '@prisma/client';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class DirectChatController {
  constructor(
    private directChatService: DirectChatService,
    private messageService: MessageService,
  ) {}

  @Get('direct-overview')
  async getDirectChatOverview(@GetUser() user: User) {
    return this.directChatService.getDirectChatOverview(user.id);
  }

  @Get(':userId')
  async getMessages(
    @GetUser() user: User,
    @Param('userId') otherUserId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50
  ) {
    return this.directChatService.getMessages(
      user.id,
      otherUserId,
      Number(page),
      Number(limit)
    );
  }

  @Post('send')
  async sendMessage(
    @GetUser() user: User,
    @Body() body: {
      receiverId: string;
      content?: string;
      imageUrl?: string;
    }
  ) {
    return this.messageService.sendMessage(
      user.id,
      body.receiverId,
      body.content,
      body.imageUrl
    );
  }
}
```

---

## **STEP 8: Gateway Simplificado**

### **8.1 WebSocket Gateway**
```typescript
// gateways/direct-chat.gateway.ts
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import { WsAuthGuard } from '../guards/ws-auth.guard';
import { DirectChatWebSocketService } from '../services/direct-chat-websocket.service';
import { AuthenticatedSocket } from '../interfaces/authenticated-socket.interface';

@WebSocketGateway({ namespace: '/chat' })
@UseGuards(WsAuthGuard)
export class DirectChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    private directChatService: DirectChatWebSocketService,
  ) {}

  handleConnection(socket: AuthenticatedSocket) {
    // Adicionar usuário ao room pessoal
    socket.join(socket.user.id);
    console.log(`User ${socket.user.id} connected to direct chat`);
  }

  handleDisconnect(socket: AuthenticatedSocket) {
    console.log(`User ${socket.user.id} disconnected from direct chat`);
  }

  @SubscribeMessage('sendDirectMessage')
  async handleSendMessage(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: {
      receiverId: string;
      content?: string;
      imageUrl?: string;
    }
  ) {
    return this.directChatService.sendMessage(
      socket,
      socket.user.id,
      payload.receiverId,
      payload.content,
      payload.imageUrl,
    );
  }

  @SubscribeMessage('markDirectChatAsRead')
  async handleMarkAsRead(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { otherUserId: string }
  ) {
    return this.directChatService.markAsRead(
      socket,
      socket.user.id,
      payload.otherUserId,
    );
  }
}
```

---

## **STEP 9: Module Configuration**

### **9.1 Direct Chat Module**
```typescript
// modules/direct-chat.module.ts
import { Module } from '@nestjs/common';
import { DirectChatController } from '../controllers/direct-chat.controller';
import { DirectChatService } from '../services/direct-chat.service';
import { DirectChatWebSocketService } from '../services/direct-chat-websocket.service';
import { DirectChatGateway } from '../gateways/direct-chat.gateway';
import { MessageService } from '../services/message.service';
import { UnreadCounterService } from '../services/unread-counter.service';
import { CacheService } from '../services/cache.service';
import { PrismaModule } from './prisma.module';
import { RedisModule } from './redis.module';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [DirectChatController],
  providers: [
    DirectChatService,
    DirectChatWebSocketService,
    DirectChatGateway,
    MessageService,
    UnreadCounterService,
    CacheService,
  ],
  exports: [
    DirectChatService,
    MessageService,
    UnreadCounterService,
  ],
})
export class DirectChatModule {}
```

---

## **STEP 10: DTOs e Validação**

### **10.1 DTOs Otimizados**
```typescript
// dtos/send-direct-message.dto.ts
import { IsUUID, IsOptional, IsString, MaxLength, IsUrl, ValidateIf } from 'class-validator';

export class SendDirectMessageDto {
  @IsUUID('4', { message: 'ID do destinatário deve ser um UUID válido' })
  receiverId: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Mensagem não pode ter mais de 2000 caracteres' })
  content?: string;

  @IsOptional()
  @IsUrl({}, { message: 'URL da imagem deve ser válida' })
  imageUrl?: string;

  @ValidateIf(o => !o.content && !o.imageUrl)
  @IsString({ message: 'Mensagem deve conter texto ou imagem' })
  _validation?: string;
}

export class MarkAsReadDto {
  @IsUUID('4', { message: 'ID do usuário deve ser um UUID válido' })
  otherUserId: string;
}
```

---

## **CHECKLIST FINAL**

- [ ] Schema Prisma atualizado com índices otimizados
- [ ] Migração executada: `npx prisma migrate dev`
- [ ] Direct Chat Service com queries RAW otimizadas
- [ ] Unread Counter Service com upserts
- [ ] Message Service com transações Prisma
- [ ] Cache Service com Redis implementado
- [ ] WebSocket Service refatorado
- [ ] Controller simplificado
- [ ] Gateway especializado para chats diretos
- [ ] Module configurado corretamente
- [ ] DTOs com validação robusta

**Resultado:** Sistema de chats diretos otimizado com NestJS + Prisma, performance excelente e código limpo.