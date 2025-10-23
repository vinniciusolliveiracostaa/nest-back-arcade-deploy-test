import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommentRepository } from "../../domain/repositories/comment.repository";
import { COMMENT_REPOSITORY_TOKEN, POST_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PostRepository } from "../../domain/repositories/post.repository";

export interface DeleteCommentInput {
  commentId: string;
  userId: string;
  isAdminOperation?: boolean;
}

export interface DeleteCommentOutput {
  success: boolean;
  message: string;
}

@Injectable()
export class DeleteCommentUseCase
  implements UseCase<DeleteCommentInput, DeleteCommentOutput>
{
  constructor(
    @Inject(COMMENT_REPOSITORY_TOKEN)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository
  ) {}

  async execute(input: DeleteCommentInput): Promise<DeleteCommentOutput> {
    const comment = await this.commentRepository.findById(input.commentId);
    console.log(input)
    console.log(comment)
    if (!comment) {
      throw new NotFoundException(
        `Comentário com ID ${input.commentId} não encontrado`
      );
    }

    const post = await this.postRepository.findById(comment.postId);
    console.log(post)
    // Verificar se o usuário pode deletar o comentário
    if (!input.isAdminOperation && !comment.canBeDeletedBy(input.userId) && input.userId !== post.userId) {
      throw new ForbiddenException(
        "Você não tem permissão para deletar este comentário"
      );
    }

    await this.commentRepository.delete(input.commentId);

    return {
      success: true,
      message: "Comentário deletado com sucesso",
    };
  }
}
