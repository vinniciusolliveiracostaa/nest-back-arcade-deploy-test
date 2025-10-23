import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { PrismaModule } from '../../prisma/prisma.module';
import { NotificationController } from './presentation/controllers/notification.controller';
import { CreateNotificationUseCase } from './application/use-cases/create-notification.use-case';
import { GetNotificationsUseCase, MarkAsReadUseCase, MarkAllAsReadUseCase, GetUnreadCountUseCase, DeleteNotificationUseCase } from './application/use-cases';
import { RegisterDeviceTokenUseCase, RemoveDeviceTokenUseCase, GetUserDeviceTokensUseCase } from './application/use-cases/device-token.use-case';
import { NotificationEventHandler } from './application/event-handlers/notification.handler';
import { NotificationRepositoryImpl } from './infraestructure/repositories/notification.repository.impl';
import { DeviceTokenRepositoryImpl } from './infraestructure/repositories/device-token.repository.impl';
import { FirebaseMessagingService } from './infraestructure/services/firebase-messaging.service';
import { INotificationRepository } from './domain/repositories/notification.repository';
import { IDeviceTokenRepository } from './domain/repositories/device-token.repository';
import { IFirebaseMessagingService } from './domain/services/firebase-messagging.interface';

const notificationRepositoryProvider = {
  provide: 'INotificationRepository',
  useClass: NotificationRepositoryImpl,
};

const deviceTokenRepositoryProvider = {
  provide: 'IDeviceTokenRepository',
  useClass: DeviceTokenRepositoryImpl,
};

const firebaseMessagingProvider = {
  provide: 'IFirebaseMessagingService',
  useClass: FirebaseMessagingService,
};

@Module({
  imports: [
    PrismaModule,
    EventEmitterModule.forRoot(),
  ],
  controllers: [NotificationController],
  providers: [
    notificationRepositoryProvider,
    deviceTokenRepositoryProvider,
    firebaseMessagingProvider,
    {
      provide: CreateNotificationUseCase,
      useFactory: (
        notificationRepo: INotificationRepository,
        deviceTokenRepo: IDeviceTokenRepository,
        firebaseMessaging: IFirebaseMessagingService,
      ) => new CreateNotificationUseCase(notificationRepo, deviceTokenRepo, firebaseMessaging),
      inject: ['INotificationRepository', 'IDeviceTokenRepository', 'IFirebaseMessagingService'],
    },
    {
      provide: GetNotificationsUseCase,
      useFactory: (notificationRepo: INotificationRepository) => new GetNotificationsUseCase(notificationRepo),
      inject: ['INotificationRepository'],
    },
    {
      provide: MarkAsReadUseCase,
      useFactory: (notificationRepo: INotificationRepository) => new MarkAsReadUseCase(notificationRepo),
      inject: ['INotificationRepository'],
    },
    {
      provide: MarkAllAsReadUseCase,
      useFactory: (notificationRepo: INotificationRepository) => new MarkAllAsReadUseCase(notificationRepo),
      inject: ['INotificationRepository'],
    },
    {
      provide: GetUnreadCountUseCase,
      useFactory: (notificationRepo: INotificationRepository) => new GetUnreadCountUseCase(notificationRepo),
      inject: ['INotificationRepository'],
    },
    {
      provide: DeleteNotificationUseCase,
      useFactory: (notificationRepo: INotificationRepository) => new DeleteNotificationUseCase(notificationRepo),
      inject: ['INotificationRepository'],
    },
    {
      provide: RegisterDeviceTokenUseCase,
      useFactory: (deviceTokenRepo: IDeviceTokenRepository) => new RegisterDeviceTokenUseCase(deviceTokenRepo),
      inject: ['IDeviceTokenRepository'],
    },
    {
      provide: RemoveDeviceTokenUseCase,
      useFactory: (deviceTokenRepo: IDeviceTokenRepository) => new RemoveDeviceTokenUseCase(deviceTokenRepo),
      inject: ['IDeviceTokenRepository'],
    },
    {
      provide: GetUserDeviceTokensUseCase,
      useFactory: (deviceTokenRepo: IDeviceTokenRepository) => new GetUserDeviceTokensUseCase(deviceTokenRepo),
      inject: ['IDeviceTokenRepository'],
    },
    NotificationEventHandler,
  ],
  exports: [
    CreateNotificationUseCase,
    GetNotificationsUseCase,
    'INotificationRepository',
    'IDeviceTokenRepository',
    'IFirebaseMessagingService',
  ],
})
export class FirebaseNotificationModule {}