import { Notification, $Enums } from '@prisma/client';
import { NotificationEntity, NotificationType, TargetType } from '../../domain/entities/notification.entity';

export class NotificationMapper {
  static toDomain(prismaNotification: Notification): NotificationEntity {
    return new NotificationEntity({
      ...prismaNotification,
      type: prismaNotification.type as unknown as NotificationType,
      targetType: prismaNotification.targetType as unknown as TargetType,
    });
  }
}