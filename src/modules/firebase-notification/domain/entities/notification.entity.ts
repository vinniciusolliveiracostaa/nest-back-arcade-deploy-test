export enum NotificationType {
  JOIN_REQUEST = 'JOIN_REQUEST',
  JOIN_APPROVED = 'JOIN_APPROVED',
  JOIN_REJECTED = 'JOIN_REJECTED',
  NEW_MESSAGE = 'NEW_MESSAGE',
  NEW_POST = 'NEW_POST',
  NEW_COMMENT = 'NEW_COMMENT',
  NEW_LIKE = 'NEW_LIKE',
  NEW_FOLLOWER = 'NEW_FOLLOWER',
  NEW_COMMUNITY = 'NEW_COMMUNITY',
  NEW_GROUP = 'NEW_GROUP',
}

export enum TargetType {
  USER = 'USER',
  COMMUNITY = 'COMMUNITY',
  GROUP_CHAT = 'GROUP_CHAT',
}

export class NotificationEntity {
  id: string;
  content: string;
  isRead: boolean;
  targetId: string;
  senderId: string | null;
  entityId: string | null;
  entityType: string | null;
  createdAt: Date;
  type: NotificationType;
  targetType: TargetType;

  constructor(partial: Partial<NotificationEntity>) {
    Object.assign(this, partial);
  }
}

export interface CreateNotificationData {
  content: string;
  targetId: string;
  type: NotificationType;
  targetType: TargetType;
  senderId?: string;
  entityId?: string;
  entityType?: string;
}

export interface NotificationWithSender extends NotificationEntity {
  sender?: {
    id: string;
    name: string;
    profileImage: string | null;
  };
}