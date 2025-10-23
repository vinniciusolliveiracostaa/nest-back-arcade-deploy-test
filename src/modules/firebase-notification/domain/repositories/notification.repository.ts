import { CreateNotificationData, NotificationEntity, NotificationWithSender } from '../entities/notification.entity';

export interface INotificationRepository {
  create(data: CreateNotificationData): Promise<NotificationEntity>;
  findById(id: string): Promise<NotificationEntity | null>;
  findByTargetId(targetId: string, targetType: string, skip?: number, take?: number): Promise<NotificationWithSender[]>;
  markAsRead(id: string): Promise<NotificationEntity>;
  markAllAsRead(targetId: string, targetType: string): Promise<number>;
  countUnread(targetId: string, targetType: string): Promise<number>;
  delete(id: string): Promise<void>;
}