import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Like } from "../../domain/entities/like.entity";
import { LikeRepository } from "../../domain/repositories/like.repository";
import { PostRepository } from "../../domain/repositories/post.repository";
import { CreateNotificationUseCase } from "../../../firebase-notification/application/use-cases/create-notification.use-case";
import { TargetType, NotificationType } from "../../../firebase-notification/domain/entities/notification.entity";
import {
  LIKE_REPOSITORY_TOKEN,
  POST_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface LikePostInput {
  userId: string;
  postId: string;
}

export interface LikePostOutput {
  id: string;
  userId: string;
  postId: string;
  likesCount: number;
  isLiked: boolean;
  message: string;
  createdAt: Date;
}

@Injectable()
export class LikePostUseCase implements UseCase<LikePostInput, LikePostOutput> {
  private readonly logger = new Logger(LikePostUseCase.name);

  constructor(
    @Inject(LIKE_REPOSITORY_TOKEN)
    private readonly likeRepository: LikeRepository,
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
    private readonly createNotification: CreateNotificationUseCase,
  ) {}

  async execute(input: LikePostInput): Promise<LikePostOutput> {
    try {
      // Buscar o post (precisamos do authorId)
      const post = await this.postRepository.findById(input.postId);
      if (!post) throw new NotFoundException("Post não encontrado");

      // Verificar se já existe um like
      let like = await this.likeRepository.findByUserAndPost(
        input.userId,
        input.postId
      );

      let message: string;
      let isLiked: boolean;

      if (!like) {
        // Criar novo like
        like = Like.create(input.userId, input.postId);
        await this.likeRepository.save(like);

        isLiked = true;
        message = "Post curtido com sucesso";

        // Notificar autor do post se não for o próprio usuário
        if (post.userId !== input.userId) {
          this.notifyPostAuthor(post.userId, input.userId, input.postId);
        }

        this.logger.log(`Post curtido: ${input.postId} por ${input.userId}`);
      } else {
        // Usuário já curtiu o post
        isLiked = true; // <- sempre true
        message = "Post já foi curtido anteriormente";
        this.logger.log(`Post já curtido: ${input.postId} por ${input.userId}`);
      }

      // Contar total de likes atualizado
      const likesCount = await this.likeRepository.countByPostId(input.postId);

      return {
        id: like.id,
        userId: like.userId,
        postId: like.postId,
        likesCount,
        isLiked,
        message,
        createdAt: like.createdAt,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error("Erro ao curtir post:", error);
      throw new BadRequestException(`Erro ao curtir post: ${error.message}`);
    }
  }

  private async notifyPostAuthor(
    postAuthorId: string,
    likerId: string,
    postId: string,
  ): Promise<void> {
    try {
      await this.createNotification.execute({
        targetId: postAuthorId,
        targetType: TargetType.USER,
        type: NotificationType.NEW_LIKE,
        content: "curtiu seu post",
        senderId: likerId,
        entityId: postId,
        entityType: "POST",
      });

      this.logger.log(`Notificação de curtida enviada ao autor do post ${postId}`);
    } catch (error) {
      // Apenas logar, não quebrar fluxo
      this.logger.error(`Erro ao notificar autor do post ${postId}:`, error);
    }
  }
}
