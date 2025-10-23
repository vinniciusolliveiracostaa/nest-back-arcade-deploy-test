import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommentRepository } from "../../domain/repositories/comment.repository";
import { COMMENT_REPOSITORY_TOKEN, POST_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";
import { PostRepository } from "../../domain/repositories/post.repository";

export interface GetPostCommentsInput {
  postId: string;
  page?: number;
  pageSize?: number;
}

export interface CommentResponse {
  id: string;
  content: string;
  user: {
    id: string;
    name: string;
    profileImage?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetPostCommentsOutput {
  comments: CommentResponse[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

@Injectable()
export class GetPostCommentsUseCase
  implements UseCase<GetPostCommentsInput, GetPostCommentsOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: GetPostCommentsInput): Promise<GetPostCommentsOutput> {
    // Valores padrão para paginação
    const page = Math.max(1, input.page || 1);
    const pageSize = Math.min(50, Math.max(1, input.pageSize || 20));
    const skip = (page - 1) * pageSize;

    // Buscar total de comentários para paginação
    const total = await this.prisma.comment.count({
      where: { postId: input.postId },
    });

    // Buscar comentários com dados do usuário
    const commentsWithUsers = await this.prisma.comment.findMany({
      where: { postId: input.postId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc", // Mais recentes primeiro
      },
      skip,
      take: pageSize,
    });
    const post = await this.postRepository.findById(input.postId);
    // Calcular dados de paginação
    const totalPages = Math.ceil(total / pageSize);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    const comments = commentsWithUsers.map((comment) => ({
      id: comment.id,
      content: comment.content,
      user: {
        id: comment.user.id,
        name: comment.user.name,
        profileImage: comment.user.profileImage || undefined,
      },
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      postAuthorId:post.userId
    }));

    return {
      comments,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext,
        hasPrev,
      },
    };
  }
}
