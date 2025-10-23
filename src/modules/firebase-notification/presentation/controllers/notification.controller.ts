import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CreateNotificationUseCase } from '../../application/use-cases/create-notification.use-case';
import { GetNotificationsUseCase, MarkAsReadUseCase, MarkAllAsReadUseCase, GetUnreadCountUseCase, DeleteNotificationUseCase } from '../../application/use-cases';
import { RegisterDeviceTokenUseCase, RemoveDeviceTokenUseCase } from '../../application/use-cases/device-token.use-case';
import { CreateNotificationDto, RegisterDeviceTokenDto } from '../dtos/notification.dto';
import { CurrentUser } from '../decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/modules/auth/presentation/guards/jwt-auth.guard';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly createNotification: CreateNotificationUseCase,
    private readonly getNotifications: GetNotificationsUseCase,
    private readonly markAsRead: MarkAsReadUseCase, 
    private readonly markAllAsRead: MarkAllAsReadUseCase,
    private readonly getUnreadCount: GetUnreadCountUseCase,
    private readonly deleteNotification: DeleteNotificationUseCase,
    private readonly registerDeviceToken: RegisterDeviceTokenUseCase,
    private readonly removeDeviceToken: RemoveDeviceTokenUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'take', required: false, type: Number })
  async getUserNotifications(
    @CurrentUser('id') userId: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return this.getNotifications.execute(userId, 'USER', skip, take);
  }

  @Get('unread/count')
    @ApiOperation({ summary: 'Get unread notifications count' })
    async getUserUnreadCount(@CurrentUser('id') userId: string) {
    const count = await this.getUnreadCount.execute(userId, 'USER');
    return { count };
    }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markNotificationAsRead(@Param('id') id: string) {
    return this.markAsRead.execute(id);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @HttpCode(HttpStatus.OK)
  async markAllNotificationsAsRead(@CurrentUser('id') userId: string) {
    const count = await this.markAllAsRead.execute(userId, 'USER');
    return { markedCount: count };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteNotificationById(@Param('id') id: string) {
    await this.deleteNotification.execute(id);
  }

  @Post('device-token')
  @ApiOperation({ summary: 'Register device token for push notifications' })
  async registerToken(
    @CurrentUser('id') userId: string,
    @Body() dto: RegisterDeviceTokenDto,
  ) {
    return this.registerDeviceToken.execute({
      userId,
      fcmToken: dto.fcmToken,
      platform: dto.platform,
    });
  }

  @Delete('device-token/:token')
  @ApiOperation({ summary: 'Remove device token' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeToken(@Param('token') token: string) {
    await this.removeDeviceToken.execute(token);
  }
}