import { Injectable } from '@nestjs/common';
import { INotificationRepository } from '../../domain/repositories/notification.repository';
import { IDeviceTokenRepository } from '../../domain/repositories/device-token.repository';
import { IFirebaseMessagingService } from '../../domain/services/firebase-messagging.interface';
import { CreateNotificationData, NotificationEntity } from '../../domain/entities/notification.entity';

@Injectable()
export class CreateNotificationUseCase {
  constructor(
    private readonly notificationRepository: INotificationRepository,
    private readonly deviceTokenRepository: IDeviceTokenRepository,
    private readonly firebaseMessaging: IFirebaseMessagingService,
  ) {}

  async execute(data: CreateNotificationData): Promise<NotificationEntity> {
    const notification = await this.notificationRepository.create(data);

    const deviceTokens = await this.deviceTokenRepository.findByUserId(data.targetId);
    
    if (deviceTokens.length > 0) {
      const fcmTokens = deviceTokens.map(dt => dt.fcmToken);
      
      await this.firebaseMessaging.sendToMultipleDevices(fcmTokens, {
        title: this.getNotificationTitle(data.type),
        body: data.content,
        data: {
          notificationId: notification.id,
          type: data.type,
          entityId: data.entityId || '',
          entityType: data.entityType || '',
        },
      });
    }

    return notification;
  }

  private getNotificationTitle(type: string): string {
    const titles: Record<string, string> = {
      NEW_FOLLOWER: 'Novo Seguidor',
      NEW_POST: 'Nova Postagem',
      NEW_COMMENT: 'Novo Comentário',
      NEW_LIKE: 'Nova Curtida',
      NEW_MESSAGE: 'Nova Mensagem',
      JOIN_REQUEST: 'Solicitação de Entrada',
      JOIN_APPROVED: 'Solicitação Aprovada',
      JOIN_REJECTED: 'Solicitação Rejeitada',
      NEW_COMMUNITY: 'Nova Comunidade',
      NEW_GROUP: 'Novo Grupo',
    };
    return titles[type] || 'Notificação';
  }
}