import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { OnEvent } from '@nestjs/event-emitter';
import { Logger, UseGuards } from '@nestjs/common';
import { NotificationEntity } from '../../domain/entities/notification.entity';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/notifications',
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationGateway.name);
  private userSockets = new Map<string, Set<string>>();

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string;
    
    if (!userId) {
      client.disconnect();
      return;
    }

    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    
    this.userSockets.get(userId).add(client.id);
    client.join(`user:${userId}`);
    
    this.logger.log(`Client connected: ${client.id} (User: ${userId})`);
  }

  handleDisconnect(client: Socket) {
    const userId = client.handshake.query.userId as string;
    
    if (userId && this.userSockets.has(userId)) {
      this.userSockets.get(userId).delete(client.id);
      
      if (this.userSockets.get(userId).size === 0) {
        this.userSockets.delete(userId);
      }
    }
    
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @OnEvent('notification.created')
  handleNotificationCreated(notification: NotificationEntity) {
    this.server
      .to(`user:${notification.targetId}`)
      .emit('notification', {
        id: notification.id,
        content: notification.content,
        type: notification.type,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
        senderId: notification.senderId,
        entityId: notification.entityId,
        entityType: notification.entityType,
      });

    this.logger.log(`Notification sent via WebSocket to user ${notification.targetId}`);
  }

  @SubscribeMessage('mark_as_read')
  handleMarkAsRead(client: Socket, notificationId: string) {
    this.logger.log(`Mark as read request from ${client.id}: ${notificationId}`);
  }

  sendToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId) && this.userSockets.get(userId).size > 0;
  }

  getOnlineUsersCount(): number {
    return this.userSockets.size;
  }
}