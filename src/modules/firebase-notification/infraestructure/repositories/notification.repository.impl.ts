import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { INotificationRepository } from '../../domain/repositories/notification.repository';
import { CreateNotificationData, NotificationEntity, NotificationWithSender } from '../../domain/entities/notification.entity';
import { NotificationMapper } from '../mappers/notification.mapper';
import { $Enums, Prisma } from '@prisma/client';


@Injectable()
export class NotificationRepositoryImpl implements INotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateNotificationData): Promise<NotificationEntity> {
    const notification = await this.prisma.notification.create({
      data: {
        content: data.content,
        targetId: data.targetId,
        type: data.type,
        targetType: data.targetType,
        senderId: data.senderId,
        entityId: data.entityId,
        entityType: data.entityType,
        isRead: false,
      },
    });

    return NotificationMapper.toDomain(notification);
  }

  async findById(id: string): Promise<NotificationEntity | null> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    return notification ? NotificationMapper.toDomain(notification) : null;
  }

  async findByTargetId(
    targetId: string,
    targetType: $Enums.TargetType | string,
    skip = 0,
    take = 20,
  ): Promise<NotificationWithSender[]> {
    // Usando raw query para evitar bug de conversão de enum
    const notifications = await this.prisma.$queryRaw<any[]>`
      SELECT 
        n.*,
        json_build_object(
          'id', u.id,
          'name', u.name,
          'profileImage', u."profile_image"
        ) as sender
      FROM "Notification" n
      LEFT JOIN "user" u ON n."senderId" = u.id
      WHERE n."targetId" = ${targetId}
      AND n."targetType" = ${targetType}::"TargetType"
      ORDER BY n."createdAt" DESC
      LIMIT ${take}
      OFFSET ${skip}
    `;

    return notifications.map(n => ({
        ...NotificationMapper.toDomain(n),
        sender: typeof n.sender === 'string' ? JSON.parse(n.sender) : n.sender,
        }))
  }

  async markAsRead(id: string): Promise<NotificationEntity> {
    const notification = await this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return NotificationMapper.toDomain(notification);
  }

  async markAllAsRead(targetId: string, targetType: $Enums.TargetType | string): Promise<number> {
    // Usando raw query para evitar bug de conversão de enum
    const result = await this.prisma.$executeRaw`
      UPDATE "Notification"
      SET "isRead" = true
      WHERE "targetId" = ${targetId}
      AND "targetType" = ${targetType}::"TargetType"
      AND "isRead" = false
    `;

    return result;
  }

  async countUnread(targetId: string, targetType: $Enums.TargetType | string): Promise<number> {
    // Usando raw query para evitar bug de conversão de enum
    const result = await this.prisma.$queryRaw<[{count: bigint}]>`
      SELECT COUNT(*)::int as count
      FROM "Notification"
      WHERE "targetId" = ${targetId}
      AND "targetType" = ${targetType}::"TargetType"
      AND "isRead" = false
    `;

    return Number(result[0]?.count || 0);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.notification.delete({
      where: { id },
    });
  }
}