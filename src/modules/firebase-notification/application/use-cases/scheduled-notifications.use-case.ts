import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../../prisma/prisma.service';
import { CreateNotificationUseCase } from '../use-cases/create-notification.use-case';
import { NotificationType, TargetType } from '../../domain/entities/notification.entity';

@Injectable()
export class ScheduledNotificationsUseCase {
  private readonly logger = new Logger(ScheduledNotificationsUseCase.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly createNotification: CreateNotificationUseCase,
  ) {}

  @Cron(CronExpression.EVERY_6_HOURS)
  async checkInactiveUsersWithFollowers() {
    this.logger.log('Checking inactive users with followers...');
    
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const inactiveUsers = await this.prisma.$queryRaw<Array<{id: string; name: string; follower_count: number}>>`
      SELECT u.id, u.name, COUNT(f.followed_user_id)::integer as follower_count
      FROM "user" u
      LEFT JOIN follow f ON u.id = f.followed_user_id
      WHERE u.id NOT IN (
        SELECT DISTINCT user_id FROM post WHERE created_at > ${threeDaysAgo}
      )
      GROUP BY u.id, u.name
      HAVING COUNT(f.followed_user_id) > 0
    `;

    this.logger.log(`Found ${inactiveUsers.length} inactive users with followers`);

    for (const user of inactiveUsers) {
      try {
        await this.createNotification.execute({
          content: `Seus ${user.follower_count} seguidores sentem sua falta! 💝 Eles estão esperando por novos posts seus!`,
          targetId: user.id,
          type: NotificationType.NEW_FOLLOWER,
          targetType: TargetType.USER,
        });
        this.logger.log(`Sent "followers miss you" notification to user ${user.id}`);
      } catch (error) {
        this.logger.error(`Failed to send notification to user ${user.id}:`, error);
      }
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_10AM)
  async sendCustomRemindersToInactiveUsers() {
    this.logger.log('Sending custom reminders to inactive users...');
    
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    const inactiveUsers = await this.prisma.$queryRaw<Array<{id: string}>>`
      SELECT u.id FROM "user" u
      WHERE u.id NOT IN (
        SELECT DISTINCT user_id FROM post WHERE created_at > ${oneDayAgo}
      )
      AND u.id NOT IN (
        SELECT DISTINCT user_id FROM like WHERE created_at > ${oneDayAgo}
      )
      AND u.id NOT IN (
        SELECT DISTINCT user_id FROM comment WHERE created_at > ${oneDayAgo}
      )
      AND u.id NOT IN (
        SELECT DISTINCT sender_id FROM messages WHERE created_at > ${oneDayAgo}
      )
    `;

    this.logger.log(`Found ${inactiveUsers.length} inactive users for custom reminders`);

    for (const user of inactiveUsers) {
      try {
        await this.createNotification.execute({
          content: 'Sentimos sua falta! 🎮 Volte ao Arcade Lunar e veja as novidades dos seus amigos!',
          targetId: user.id,
          type: NotificationType.NEW_COMMUNITY,
          targetType: TargetType.USER,
        });
        this.logger.log(`Sent custom reminder to user ${user.id}`);
      } catch (error) {
        this.logger.error(`Failed to send reminder to user ${user.id}:`, error);
      }
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupOldNotifications() {
    this.logger.log('Cleaning up old read notifications...');
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await this.prisma.notification.deleteMany({
      where: {
        isRead: true,
        createdAt: {
          lt: thirtyDaysAgo,
        },
      },
    });

    this.logger.log(`Deleted ${result.count} old read notifications`);
  }
}