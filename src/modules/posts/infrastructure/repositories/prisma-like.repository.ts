import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { Like } from "../../domain/entities/like.entity";
import { LikeRepository } from "../../domain/repositories/like.repository";

@Injectable()
export class PrismaLikeRepository implements LikeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(like: Like): Promise<Like> {
    const createdLike = await this.prisma.like.create({
      data: {
        id: like.id,
        userId: like.userId,
        postId: like.postId,
      },
    });

    return this.mapToDomainEntity(createdLike);
  }

  async findById(id: string): Promise<Like | null> {
    const like = await this.prisma.like.findUnique({
      where: { id },
    });

    if (!like) {
      return null;
    }

    return this.mapToDomainEntity(like);
  }

  async findByUserAndPost(
    userId: string,
    postId: string
  ): Promise<Like | null> {
    const like = await this.prisma.like.findFirst({
      where: { userId, postId },
    });

    if (!like) {
      return null;
    }

    return this.mapToDomainEntity(like);
  }

  async findByPostId(postId: string): Promise<Like[]> {
    const likes = await this.prisma.like.findMany({
      where: { postId },
      orderBy: { createdAt: "desc" },
    });

    return likes.map(this.mapToDomainEntity);
  }

  async findByUserId(userId: string): Promise<Like[]> {
    const likes = await this.prisma.like.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return likes.map(this.mapToDomainEntity);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.like.delete({
      where: { id },
    });
  }

  async deleteByUserAndPost(userId: string, postId: string): Promise<void> {
    const like = await this.prisma.like.findFirst({
      where: { userId, postId },
    });

    if (like) {
      await this.prisma.like.delete({
        where: { id: like.id },
      });
    }
  }

  async countByPostId(postId: string): Promise<number> {
    return this.prisma.like.count({
      where: { postId },
    });
  }

  async existsByUserAndPost(userId: string, postId: string): Promise<boolean> {
    const like = await this.prisma.like.findFirst({
      where: { userId, postId },
      select: { id: true },
    });
    return !!like;
  }

  private mapToDomainEntity(prismaLike: any): Like {
    return Like.restore(
      prismaLike.id,
      prismaLike.userId,
      prismaLike.postId,
      prismaLike.createdAt,
      prismaLike.updatedAt
    );
  }
}
