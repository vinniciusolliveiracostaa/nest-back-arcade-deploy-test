import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { Follow } from "../../domain/entities/follow.entity";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import crypto from "crypto"

@Injectable()
export class PrismaFollowRepository implements FollowRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(follow: Follow): Promise<Follow> {
    const savedFollow = await this.prisma.follow.create({
      data: {
        followingUserId: follow.followerId,
        followedUserId: follow.followedId,
      },
    });

    return Follow.restore(
      follow.id, // Use the domain entity id
      savedFollow.followingUserId,
      savedFollow.followedUserId,
      savedFollow.createdAt
    );
  }

  async findByFollowingAndFollowed(
    followingUserId: string,
    followedUserId: string
  ): Promise<Follow | null> {
    const follow = await this.prisma.follow.findUnique({
      where: {
        followingUserId_followedUserId: {
          followingUserId,
          followedUserId,
        },
      },
    });

    if (!follow) {
      return null;
    }

    return Follow.restore(
      crypto.randomUUID(), // Generate domain id
      follow.followingUserId,
      follow.followedUserId,
      follow.createdAt
    );
  }

  async findFollowersByUserId(
    userId: string,
    offset?: number,
    limit?: number
  ): Promise<Follow[]> {
    const follows = await this.prisma.follow.findMany({
      where: { followedUserId: userId },
      orderBy: { createdAt: "desc" },
      ...(offset !== undefined && { skip: offset }),
      ...(limit !== undefined && { take: limit }),
    });

    return follows.map((follow) =>
      Follow.restore(
        crypto.randomUUID(), // Generate domain id
        follow.followingUserId,
        follow.followedUserId,
        follow.createdAt
      )
    );
  }

  async findFollowingByUserId(
    userId: string,
    offset?: number,
    limit?: number
  ): Promise<Follow[]> {
    const follows = await this.prisma.follow.findMany({
      where: { followingUserId: userId },
      orderBy: { createdAt: "desc" },
      ...(offset !== undefined && { skip: offset }),
      ...(limit !== undefined && { take: limit }),
    });

    return follows.map((follow) =>
      Follow.restore(
        crypto.randomUUID(), // Generate domain id
        follow.followingUserId,
        follow.followedUserId,
        follow.createdAt
      )
    );
  }

  async delete(followingUserId: string, followedUserId: string): Promise<void> {
    await this.prisma.follow.delete({
      where: {
        followingUserId_followedUserId: {
          followingUserId,
          followedUserId,
        },
      },
    });
  }

  async existsByFollowingAndFollowed(
    followingUserId: string,
    followedUserId: string
  ): Promise<boolean> {
    const follow = await this.prisma.follow.findUnique({
      where: {
        followingUserId_followedUserId: {
          followingUserId,
          followedUserId,
        },
      },
      select: { followingUserId: true }, // Select an existing field
    });

    return !!follow;
  }

  async countFollowersByUserId(userId: string): Promise<number> {
    return this.prisma.follow.count({
      where: { followedUserId: userId },
    });
  }

  async countFollowingByUserId(userId: string): Promise<number> {
    return this.prisma.follow.count({
      where: { followingUserId: userId },
    });
  }

  async getMutualFollowers(userId: string): Promise<Follow[]> {
    const follows = await this.prisma.follow.findMany({
      where: {
        followingUserId: userId,
        followed: {
          followers: {
            some: {
              followingUserId: userId,
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return follows.map((follow) =>
      Follow.restore(
        crypto.randomUUID(), // Generate domain id
        follow.followingUserId,
        follow.followedUserId,
        follow.createdAt
      )
    );
  }
}
