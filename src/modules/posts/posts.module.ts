import { Module } from '@nestjs/common'
import { PrismaModule } from '../../prisma/prisma.module'
import { CloudinarysModule } from '../cloudinarys/cloudinarys.module'

// Infrastructure
import { PrismaPostRepository } from './infrastructure/repositories/prisma-post.repository'
import { PrismaCommentRepository } from './infrastructure/repositories/prisma-comment.repository'
import { PrismaLikeRepository } from './infrastructure/repositories/prisma-like.repository'
import { HybridImageUploadService } from './infrastructure/services/hybrid-image-upload.service'

// Application Services and Use Cases
import { CreatePostUseCase } from './application/use-cases/create-post.use-case'
import { CreateCommentUseCase } from './application/use-cases/create-comment.use-case'
import { DeleteCommentUseCase } from './application/use-cases/delete-comment.use-case'
import { DeletePostUseCase } from './application/use-cases/delete-post.use-case'
import { FindAllPostsUseCase } from './application/use-cases/find-all-posts.use-case'
import { FindPostByIdUseCase } from './application/use-cases/find-post-by-id.use-case'
import { LikePostUseCase } from './application/use-cases/like-post.use-case'
import { UnlikePostUseCase } from './application/use-cases/unlike-post.use-case'
import { GetPersonalizedFeedUseCase } from './application/use-cases/get-personalized-feed.use-case'
import { GetGlobalFeedUseCase } from './application/use-cases/get-global-feed.use-case'
import { GetCommunityFeedUseCase } from './application/use-cases/get-community-feed.use-case'
import { FindCommentsByPostUseCase } from './application/use-cases/find-comments-by-post.use-case'
import { FindLikesByPostUseCase } from './application/use-cases/find-likes-by-post.use-case'
import { GetShareableLinkUseCase } from './application/use-cases/get-shareable-link.use-case'
import { UpdatePostUseCase } from './application/use-cases/update-post.use-case'
import { GetPostCommentsUseCase } from './application/use-cases/get-post-comments.use-case'

// Presentation
import { PostsController } from './presentation/controllers/posts.controller'

// Domain Tokens
import {
  POST_REPOSITORY_TOKEN,
  POLL_REPOSITORY_TOKEN,
  OPTION_REPOSITORY_TOKEN,
  COMMENT_REPOSITORY_TOKEN,
  LIKE_REPOSITORY_TOKEN,
  IMAGE_UPLOAD_SERVICE_TOKEN,
  VOTE_REPOSITORY_TOKEN,
} from './domain/repositories/tokens'
import { VoteForPollUseCase } from './application/use-cases/votefor-poll.use-case'
import { PrismaPollRepository } from './infrastructure/repositories/prisma-poll.repository'
import { PrismaVoteRepository } from './infrastructure/repositories/prisma-vote.repository'
import { FirebaseNotificationModule } from '../firebase-notification/notification.module'
import { FollowModule } from '../follow/follow.module'
import { GetUserPostsUseCase } from './application/use-cases/get-user-posts.use-case'

@Module({
  imports: [PrismaModule, CloudinarysModule, FirebaseNotificationModule, FollowModule],
  controllers: [PostsController],
  providers: [
    // Infrastructure
    {
      provide: POST_REPOSITORY_TOKEN,
      useClass: PrismaPostRepository,
    },
    {
      provide: POLL_REPOSITORY_TOKEN,
      useClass: PrismaPollRepository,
    },
    {
      provide: VOTE_REPOSITORY_TOKEN,
      useClass: PrismaVoteRepository,
    },
    {
      provide: OPTION_REPOSITORY_TOKEN,
      useClass: PrismaPollRepository,
    },
    {
      provide: COMMENT_REPOSITORY_TOKEN,
      useClass: PrismaCommentRepository,
    },
    {
      provide: LIKE_REPOSITORY_TOKEN,
      useClass: PrismaLikeRepository,
    },
    {
      provide: IMAGE_UPLOAD_SERVICE_TOKEN,
      useClass: HybridImageUploadService,
    },

    // Use Cases
    CreatePostUseCase,
    CreateCommentUseCase,
    DeleteCommentUseCase,
    DeletePostUseCase,
    FindAllPostsUseCase,
    FindPostByIdUseCase,
    LikePostUseCase,
    UnlikePostUseCase,
    GetPersonalizedFeedUseCase,
    GetGlobalFeedUseCase,
    GetCommunityFeedUseCase,
    GetUserPostsUseCase,
    FindCommentsByPostUseCase,
    FindLikesByPostUseCase,
    GetShareableLinkUseCase,
    UpdatePostUseCase,
    GetPostCommentsUseCase,
    VoteForPollUseCase,
  ],
  exports: [
    // Use Cases que podem ser utilizados por outros módulos
    FindAllPostsUseCase,
    FindPostByIdUseCase,
    CreatePostUseCase,
    LikePostUseCase,
    UnlikePostUseCase,
  ],
})
export class PostsModule {}
