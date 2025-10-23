import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Comment } from "../../domain/entities/comment.entity";
import { CommentRepository } from "../../domain/repositories/comment.repository";
import { COMMENT_REPOSITORY_TOKEN, POST_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PostRepository } from "../../domain/repositories/post.repository";

export interface FindCommentsByPostInput {
  postId: string;
}

export interface CommentResponse {
  id: string;
  content: string;
  userId: string;
  postId: string;
  createdAt: Date;
  updatedAt: Date;
  postAuthorId: string;
}

export type FindCommentsByPostOutput = CommentResponse[];

@Injectable()
export class FindCommentsByPostUseCase
  implements UseCase<FindCommentsByPostInput, FindCommentsByPostOutput>
{
  constructor(
    @Inject(COMMENT_REPOSITORY_TOKEN)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository
  ) {}

  async execute(
    input: FindCommentsByPostInput
  ): Promise<FindCommentsByPostOutput> {
    const comments = await this.commentRepository.findByPostId(input.postId);
    const post = await this.postRepository.findById(input.postId);
    return comments.map(c=>this.mapCommentToResponse(c, post.userId));
  }

  private mapCommentToResponse(comment: Comment, postAuthorId:string): CommentResponse {
    return {
      id: comment.id,
      content: comment.content,
      userId: comment.userId,
      postId: comment.postId,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      postAuthorId:postAuthorId
    };
  }
}
