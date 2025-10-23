import { Injectable } from "@nestjs/common";
import { PrismaAdapter } from "../../../../shared/infrastructure/adapters/database/prisma.adapter";
import {
  UserProfileRepository,
  UserSearchFilters,
} from "../../domain/repositories/user-profile.repository";
import {
  UserProfile,
  UserStats,
} from "../../domain/entities/user-profile.entity";

@Injectable()
export class PrismaUserProfileRepository
  extends PrismaAdapter
  implements UserProfileRepository
{
  async findById(id: string): Promise<UserProfile | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            posts: true,
            following: true,
            followers: true,
          },
        },
      },
    });

    if (!user) return null;

    const stats: UserStats = {
      postsCount: user._count.posts,
      followersCount: user._count.followers,
      followingCount: user._count.following,
    };

    return UserProfile.restore(
      user.id,
      user.name,
      user.email,
      user.profileImage || undefined,
      user.profileBannerImage || undefined,
      user.description || undefined,
      user.isEmailConfirmed,
      stats,
      user.createdAt,
      user.createdAt
    );
  }

  async findByEmail(email: string): Promise<UserProfile | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        _count: {
          select: {
            posts: true,
            following: true,
            followers: true,
          },
        },
      },
    });

    if (!user) return null;

    const stats: UserStats = {
      postsCount: user._count.posts,
      followersCount: user._count.followers,
      followingCount: user._count.following,
    };

    return UserProfile.restore(
      user.id,
      user.name,
      user.email,
      user.profileImage || undefined,
      user.profileBannerImage || undefined,
      user.description || undefined,
      user.isEmailConfirmed,
      stats,
      user.createdAt,
      user.createdAt
    );
  }

  async searchUsers(filters: UserSearchFilters): Promise<UserProfile[]> {
    const users = await this.prisma.user.findMany({
      where: {
        name: {
          contains: filters.name,
          mode: "insensitive",
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        description: true,
        isEmailConfirmed: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
            following: true,
            followers: true,
          },
        },
      },
      take: filters.limit || 20,
      orderBy: {
        name: "asc",
      },
    });

    return users.map((user) => {
      const stats: UserStats = {
        postsCount: user._count.posts,
        followersCount: user._count.followers,
        followingCount: user._count.following,
      };

      return UserProfile.restore(
        user.id,
        user.name,
        user.email,
        user.profileImage || undefined,
        undefined, // profileBannerImage não incluído na busca
        user.description || undefined,
        user.isEmailConfirmed,
        stats,
        user.createdAt,
        user.createdAt
      );
    });
  }

  async findManyByIds(ids: string[]): Promise<UserProfile[]> {
    const users = await this.prisma.user.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      include: {
        _count: {
          select: {
            posts: true,
            following: true,
            followers: true,
          },
        },
      },
    });

    return users.map((user) => {
      const stats: UserStats = {
        postsCount: user._count.posts,
        followersCount: user._count.followers,
        followingCount: user._count.following,
      };

      return UserProfile.restore(
        user.id,
        user.name,
        user.email,
        user.profileImage || undefined,
        user.profileBannerImage || undefined,
        user.description || undefined,
        user.isEmailConfirmed,
        stats,
        user.createdAt,
        user.createdAt
      );
    });
  }

  async save(userProfile: UserProfile): Promise<UserProfile> {
    const created = await this.prisma.user.create({
      data: {
        id: userProfile.id,
        name: userProfile.name,
        email: userProfile.email.toString(),
        profileImage: userProfile.profileImage?.toString(),
        profileBannerImage: userProfile.bannerImage?.toString(),
        description: userProfile.description?.toString(),
        isEmailConfirmed: userProfile.isEmailConfirmed,
        password: "", // Password é gerenciado pelo Auth module
      },
      include: {
        _count: {
          select: {
            posts: true,
            following: true,
            followers: true,
          },
        },
      },
    });

    const stats: UserStats = {
      postsCount: created._count.posts,
      followersCount: created._count.followers,
      followingCount: created._count.following,
    };

    return UserProfile.restore(
      created.id,
      created.name,
      created.email,
      created.profileImage || undefined,
      created.profileBannerImage || undefined,
      created.description || undefined,
      created.isEmailConfirmed,
      stats,
      created.createdAt,
      created.createdAt
    );
  }

  async update(userProfile: UserProfile): Promise<UserProfile> {
    const updated = await this.prisma.user.update({
      where: { id: userProfile.id },
      data: {
        profileImage: userProfile.profileImage?.toString(),
        profileBannerImage: userProfile.bannerImage?.toString(),
        description: userProfile.description?.toString(),
        isEmailConfirmed: userProfile.isEmailConfirmed,
      },
      include: {
        _count: {
          select: {
            posts: true,
            following: true,
            followers: true,
          },
        },
      },
    });

    const stats: UserStats = {
      postsCount: updated._count.posts,
      followersCount: updated._count.followers,
      followingCount: updated._count.following,
    };

    return UserProfile.restore(
      updated.id,
      updated.name,
      updated.email,
      updated.profileImage || undefined,
      updated.profileBannerImage || undefined,
      updated.description || undefined,
      updated.isEmailConfirmed,
      stats,
      updated.createdAt,
      updated.createdAt
    );
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id },
    });
  }
}
