import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { AuthModule } from './modules/auth/auth.module'
import { ConfigModule } from '@nestjs/config'
import { UserModule } from './modules/user/user.module'
import { FollowModule } from './modules/follow/follow.module'
import { PostsModule } from './modules/posts/posts.module'
import { CommunityModule } from './modules/community/community.module'
import { ChatMessagesModule } from './modules/chat-messages/chat-messages.module'
import { TokensModule } from './modules/tokens/tokens.module'
import { StoreModule } from './modules/store/store.module'
import { GlobalExceptionFilter } from './shared/infrastructure/filters/global-exception.filter'
import { ScheduleModule } from '@nestjs/schedule'
import { ServeStaticModule } from '@nestjs/serve-static'
import { join } from 'path'
import { PerformanceMiddleware } from './shared/infrastructure/middleware/performance.middleware'
import { RequestIdMiddleware } from './shared/infrastructure/middleware/request-id.middleware'
import { validateEnvironment } from './shared/config/env.validation'
import { SharedModule } from './shared/shared.module'
import { SearchGeneralModule } from './modules/search-general/search-general.module'
import { FirebaseNotificationModule } from './modules/firebase-notification/notification.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production'
          ? '.env.production'
          : '.env',
      validate: validateEnvironment,
      cache: true,
    }),
    SharedModule,
    ScheduleModule.forRoot(),
    AuthModule,
    UserModule,
    FollowModule,
    PostsModule,
    CommunityModule,
    ChatMessagesModule,
    FirebaseNotificationModule,
    TokensModule,
    SearchGeneralModule,
    StoreModule,
    // Em produção, considerar CDN para arquivos estáticos
    // Servir arquivos estáticos em desenvolvimento e produção
    ServeStaticModule.forRoot({
      rootPath: 'http://localhost:3000',
      serveRoot: '/uploads',
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    // Melhorias futuras: Logger estruturado e Cache global
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Otimizações futuras: SecurityMiddleware seletivo, CORS middleware, Rate limiting por rota

    // Request ID deve ser o primeiro middleware
    consumer.apply(RequestIdMiddleware).forRoutes('*')

    consumer
      .apply(PerformanceMiddleware)
      .exclude(
        { path: '/health', method: RequestMethod.GET },
        { path: '/security/health', method: RequestMethod.GET },
        { path: '/favicon.ico', method: RequestMethod.GET },
      )
      .forRoutes('*')
  }
}
