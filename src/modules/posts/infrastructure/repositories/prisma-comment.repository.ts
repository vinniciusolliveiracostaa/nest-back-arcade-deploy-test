import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { Comment } from "../../domain/entities/comment.entity";
import { CommentRepository } from "../../domain/repositories/comment.repository";

@Injectable()
export class PrismaCommentRepository implements CommentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(comment: Comment): Promise<Comment> {
    const createdComment = await this.prisma.comment.create({
      data: {
        id: comment.id,
        content: comment.content,
        userId: comment.userId,
        postId: comment.postId,
      },
    });

    return this.mapToDomainEntity(createdComment);
  }

  async findById(id: string): Promise<Comment | null> {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      return null;
    }

    return this.mapToDomainEntity(comment);
  }

  async findByPostId(postId: string): Promise<Comment[]> {
    const comments = await this.prisma.comment.findMany({
      where: { postId },
      orderBy: { createdAt: "desc" },
    });

    return comments.map(this.mapToDomainEntity);
  }

  async findByUserId(userId: string): Promise<Comment[]> {
    const comments = await this.prisma.comment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return comments.map(this.mapToDomainEntity);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.comment.delete({
      where: { id },
    });
  }

  async deleteByUserAndId(userId: string, commentId: string): Promise<void> {
    await this.prisma.comment.delete({
      where: {
        id: commentId,
        userId: userId,
      },
    });
  }

  async countByPostId(postId: string): Promise<number> {
    return this.prisma.comment.count({
      where: { postId },
    });
  }

  async existsById(id: string): Promise<boolean> {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!comment;
  }

  private mapToDomainEntity(prismaComment: any): Comment {
    return Comment.restore(
      prismaComment.id,
      prismaComment.postId,
      prismaComment.userId,
      prismaComment.content,
      prismaComment.createdAt,
      prismaComment.updatedAt
    );
  }
}
