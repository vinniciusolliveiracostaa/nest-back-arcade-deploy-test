import { Module } from "@nestjs/common";

// Application Layer
import { FollowUserUseCase } from "./application/use-cases/follow-user.use-case";
import { UnfollowUserUseCase } from "./application/use-cases/unfollow-user.use-case";
import { GetFollowersUseCase } from "./application/use-cases/get-followers.use-case";
import { GetFollowingUseCase } from "./application/use-cases/get-following.use-case";
import { GetMutualFollowersUseCase } from "./application/use-cases/get-mutual-followers.use-case";
import { IsFollowingUseCase } from "./application/use-cases/is-following.use-case";

// Infrastructure Layer
import { PrismaFollowRepository } from "./infrastructure/repositories/prisma-follow.repository";

// Presentation Layer
import { FollowController } from "./presentation/controllers/follow.controller";

// Domain Tokens
import { FOLLOW_REPOSITORY_TOKEN } from "./domain/repositories/tokens";

// Shared Modules
import { PrismaModule } from "../../prisma/prisma.module";
import { FirebaseNotificationModule } from "../firebase-notification/notification.module";

@Module({
  imports: [PrismaModule, FirebaseNotificationModule],
  controllers: [FollowController],
  providers: [
    // Use Cases
    FollowUserUseCase,
    UnfollowUserUseCase,
    GetFollowersUseCase,
    GetFollowingUseCase,
    GetMutualFollowersUseCase,
    IsFollowingUseCase,

    // Repository Implementations
    {
      provide: FOLLOW_REPOSITORY_TOKEN,
      useClass: PrismaFollowRepository,
    },
  ],
  exports: [
    // Use Cases for other modules
    FollowUserUseCase,
    UnfollowUserUseCase,
    GetFollowersUseCase,
    GetFollowingUseCase,
    GetMutualFollowersUseCase,
    IsFollowingUseCase,
    FOLLOW_REPOSITORY_TOKEN,
  ],
})
export class FollowModule {}
