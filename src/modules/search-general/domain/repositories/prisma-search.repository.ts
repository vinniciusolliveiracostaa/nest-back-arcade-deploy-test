import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ISearchRepository } from '../../domain/repositories/search.repository.interface';
import {
  SearchResultUser,
  SearchResultPost,
  SearchResultCommunity,
  SearchResultGroup,
  EngagementStats,
} from '../../domain/entities/search-result.entity';

@Injectable()
export class PrismaSearchRepository implements ISearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUsers(query: string, limit = 50): Promise<SearchResultUser[]> {
    return this.prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,

        profileImage: true,
        _count: { select: { posts: true, following: true } },
      },
      take: limit,
    });
  }

  async findPosts(query: string, limit = 100): Promise<SearchResultPost[]> {
    return this.prisma.post.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { body: { contains: query, mode: 'insensitive' } },
          { user: { name: { contains: query, mode: 'insensitive' } } },
        ],
      },
      select: {
        id: true,
        title: true,
        body: true,
        createdAt: true,
        image: true,
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,

            _count: { select: { followers: true } },
            followers: { select: { followedUserId: true } },
          },
        },
        comments: {
          select: {
            id: true,
            user: {
              select: {
                id: true,
                name: true,
                
                _count: { select: { followers: true } },
                followers: { select: { followedUserId: true } },
              },
            },
          },
        },
        likes: { select: { id: true, userId: true } },
      },
      take: limit,
    });
  }

  async findCommunities(query: string, limit = 50): Promise<SearchResultCommunity[]> {
    return this.prisma.community.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        description: true,
        _count: { select: { members: true, posts: true } },
      },
      take: limit,
    });
  }

  async findGroups(query: string, limit = 50): Promise<SearchResultGroup[]> {
    return this.prisma.groupChat.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        description: true,
        _count: { select: { members: true, messages: true } },
      },
      take: limit,
    });
  }

  async getEngagementStats(): Promise<EngagementStats> {
    // Busca a data mais recente de post
    const stats = await this.prisma.post.aggregate({
      _max: { createdAt: true },
    });

    // Busca posts para calcular max de likes e comments
    const postsWithCounts = await this.prisma.post.findMany({
      select: {
        likes: { select: { id: true } },
        comments: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });

    const maxLikes = Math.max(...postsWithCounts.map(p => p.likes.length), 1);
    const maxComments = Math.max(...postsWithCounts.map(p => p.comments.length), 1);

    // ✅ CORREÇÃO: Busca o usuário com mais seguidores
    const userWithMostFollowers = await this.prisma.user.findFirst({
      select: {
        _count: {
          select: {
            followers: true
          }
        }
      },
      orderBy: {
        followers: {
          _count: 'desc'
        }
      }
    });

    const maxFollowers = userWithMostFollowers?._count?.followers || 0;

    return {
      maxLikes,
      maxComments,
      maxFollowers,
      newestPostDate: stats._max.createdAt || new Date(),
    };
  }
}
