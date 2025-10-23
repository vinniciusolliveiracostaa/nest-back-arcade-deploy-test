import {
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Comment } from "../../domain/entities/comment.entity";
import { CommentRepository } from "../../domain/repositories/comment.repository";
import { PostRepository } from "../../domain/repositories/post.repository";
import { CreateNotificationUseCase } from "../../../firebase-notification/application/use-cases/create-notification.use-case";
import { TargetType, NotificationType } from "../../../firebase-notification/domain/entities/notification.entity";
import {
  COMMENT_REPOSITORY_TOKEN,
  POST_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface CreateCommentInput {
  postId: string;
  content: string;
  userId: string;
}

export interface CreateCommentOutput {
  id: string;
  content: string;
  postId: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class CreateCommentUseCase
  implements UseCase<CreateCommentInput, CreateCommentOutput>
{
  private readonly logger = new Logger(CreateCommentUseCase.name);

  constructor(
    @Inject(COMMENT_REPOSITORY_TOKEN)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
    private readonly createNotification: CreateNotificationUseCase,
  ) {}

  async execute(input: CreateCommentInput): Promise<CreateCommentOutput> {
    try {
      // Verificar se o post existe
      const post = await this.postRepository.findById(input.postId);
      if (!post) {
        throw new NotFoundException("Post não encontrado");
      }

      // Criar o comentário
      const comment = Comment.create({
        content: input.content,
        userId: input.userId,
        postId: input.postId,
      });

      // Salvar no repositório
      const savedComment = await this.commentRepository.save(comment);

      // NOTIFICAR O AUTOR DO POST (se não for o próprio usuário comentando)
      if (post.userId !== input.userId) {
        this.notifyPostAuthor(post.userId, input.userId, input.postId, input.content)
          .catch(error => {
            this.logger.error(`Erro ao notificar autor do post ${input.postId}:`, error)
          });
      }

      this.logger.log(`Comentário criado com sucesso: ${savedComment.id}`);

      return {
        id: savedComment.id,
        content: savedComment.content,
        postId: savedComment.postId,
        userId: savedComment.userId,
        createdAt: savedComment.createdAt,
        updatedAt: savedComment.updatedAt,
      };
    } catch (error) {
      this.logger.error("Erro ao criar comentário:", error);
      throw new BadRequestException(
        `Erro ao criar comentário: ${error.message}`
      );
    }
  }

  private async notifyPostAuthor(
    postAuthorId: string,
    commenterId: string,
    postId: string,
    commentContent: string,
  ): Promise<void> {
    try {
      // Trunca o conteúdo do comentário para 100 caracteres
      const content = commentContent.length > 100
        ? `${commentContent.substring(0, 100)}...`
        : commentContent;

      await this.createNotification.execute({
        targetId: postAuthorId,
        targetType: TargetType.USER,
        type: NotificationType.NEW_COMMENT,
        content: `comentou: "${content}"`,
        senderId: commenterId,
        entityId: postId,
        entityType: 'POST',
      });

      this.logger.log(`Notificação de comentário enviada ao autor do post ${postId}`);
    } catch (error) {
      this.logger.error('Erro ao notificar autor do post:', error);
      throw error;
    }
  }
}