import { Injectable } from '@nestjs/common';
import { INotificationRepository } from '../../domain/repositories/notification.repository';
import { NotificationEntity, NotificationWithSender } from '../../domain/entities/notification.entity';

@Injectable()
export class GetNotificationsUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(targetId: string, targetType: string, skip = 0, take = 20): Promise<NotificationWithSender[]> {
    return this.notificationRepository.findByTargetId(targetId, targetType, skip, take);
  }
}

@Injectable()
export class MarkAsReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(id: string): Promise<NotificationEntity> {
    return this.notificationRepository.markAsRead(id);
  }
}

@Injectable()
export class MarkAllAsReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(targetId: string, targetType: string): Promise<number> {
    return this.notificationRepository.markAllAsRead(targetId, targetType);
  }
}

@Injectable()
export class GetUnreadCountUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(targetId: string, targetType: string): Promise<number> {
    return this.notificationRepository.countUnread(targetId, targetType);
  }
}

@Injectable()
export class DeleteNotificationUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(id: string): Promise<void> {
    return this.notificationRepository.delete(id);
  }
}