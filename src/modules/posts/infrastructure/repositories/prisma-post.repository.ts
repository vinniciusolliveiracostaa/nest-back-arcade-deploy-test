import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../../prisma/prisma.service'
import { Post, PostStats } from '../../domain/entities/post.entity'
import {
  PostRepository,
  FindPostsOptions,
} from '../../domain/repositories/post.repository'
import { Option } from '../../domain/entities/option.entity'
import { Poll, Vote } from '../../domain/entities/poll.entity'

@Injectable()
export class PrismaPostRepository implements PostRepository {
  private readonly logger = new Logger(PrismaPostRepository.name)

  private readonly metrics = {
    queryCount: 0,
    slowQueryCount: 0,
    averageQueryTime: 0,
    lastSlowQuery: null as string | null,
    indexOptimizedQueries: 0,
  }

  constructor(private readonly prisma: PrismaService) {}

  private async measureQuery<T>(
    operation: string,
    query: () => Promise<T>,
    isIndexOptimized = false,
  ): Promise<T> {
    const startTime = Date.now()

    try {
      this.logger.debug(`Iniciando query: ${operation}`)
      const result = await query()

      const duration = Date.now() - startTime
      this.metrics.queryCount++
      this.metrics.averageQueryTime =
        (this.metrics.averageQueryTime + duration) / this.metrics.queryCount

      if (isIndexOptimized) {
        this.metrics.indexOptimizedQueries++
      }

      if (duration > 500) {
        this.metrics.slowQueryCount++
        this.metrics.lastSlowQuery = operation
        this.logger.warn(
          `Query lenta detectada: ${operation} (${duration}ms) - ` +
            `${isIndexOptimized ? 'VERIFICAR ÍNDICES!' : 'Considerar índices'}`,
        )
      } else {
        this.logger.debug(`Query concluída: ${operation} (${duration}ms)`)
      }

      return result
    } catch (error) {
      const duration = Date.now() - startTime
      this.logger.error(
        `Query falhou: ${operation} (${duration}ms) - ${error.message}`,
      )
      throw error
    }
  }

  getMetrics() {
    return {
      ...this.metrics,
      indexOptimizationRate:
        this.metrics.queryCount > 0
          ? (
              (this.metrics.indexOptimizedQueries / this.metrics.queryCount) *
              100
            ).toFixed(2) + '%'
          : '0%',
    }
  }

  async save(post: Post): Promise<Post> {
    return this.measureQuery(`save-post-${post.id}`, async () => {
      const result = await this.prisma.$transaction(async (tx) => {
        const data = {
          id: post.id,
          title: post.title,
          body: post.body,
          image: post.imageUrl,
          userId: post.userId,
          postType: post.postType,
          isItalic: post.isItalic,
          communityId: post.communityId,
          textColor: post.textColorValue,
          textAlign: post.textAlign,
        }
        let pollData
        if (post.poll) {
          const optionsData = post.poll.options.map((o) => ({
            id: o.id,
            name: o.name,
            votes: 0,
          }))
          pollData = {
            id: post.poll.id,
            multi_choice: post.poll.multi_choice,
            options: {
              create: optionsData,
            },
          }
        }

        const createdPost = await tx.post.create({
          data: {
            ...data,
            ...(pollData ? { poll: { create: pollData } } : {}),
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true,
              },
            },
            likes: {
              select: {
                userId: true,
              },
            },
            comments: {
              select: {
                id: true,
              },
            },
            poll: { include: { options: true } },
          },
        })

        this.logger.log(
          `Post criado com sucesso: ${post.id} por usuário ${post.userId}`,
        )
        return createdPost
      })

      return this.mapToDomainEntity(result)
    })
  }

  async findById(id: string, currentUserId?: string): Promise<Post | null> {
    return this.measureQuery(`findById-${id}`, async () => {
      const post = await this.prisma.post.findUnique({
        where: { id },
        include: {
          likes: {
            select: {
              userId: true,
            },
          },
          comments: {
            select: {
              id: true,
            },
          },
          poll: { include: { options: true, votes: true } },
        },
      })

      if (!post) {
        this.logger.debug(`Post não encontrado: ${id}`)
        return null
      }

      return this.mapToDomainEntity(post, currentUserId)
    })
  }

  async findAll(options?: FindPostsOptions): Promise<Post[]> {
    return this.measureQuery(
      `findAll-page-${options?.page || 1}`,
      async () => {
        if (options?.page && options.page < 1) {
          throw new Error('Page deve ser maior que 0')
        }

        if (options?.pageSize && options.pageSize < 1) {
          throw new Error('PageSize deve ser maior que 0')
        }

        const maxPageSize = 100
        if (options?.pageSize && options.pageSize > maxPageSize) {
          throw new Error(`PageSize não pode exceder ${maxPageSize} itens`)
        }

        const where: any = {}


        if (options?.userId) {
          where.userId = options.userId
        }

        if (options?.communityId) {
          where.communityId = options.communityId
        }

        const validatedPage = Math.max(1, options?.page || 1)
        const validatedPageSize = Math.min(
          maxPageSize,
          Math.max(1, options?.pageSize || 20),
        )

        const skip = (validatedPage - 1) * validatedPageSize
        const take = validatedPageSize

        console.log('🔍 REPOSITORY Query options:', {
          currentUserId: options?.currentUserId,
          where,
          skip,
          take
        });

        const posts = await this.prisma.post.findMany({
          where: where, 
          skip: skip,
          take: take,
          include: {
            poll: { include: { options: true, votes: true } },
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true,
              },
            },
            
            likes: {
              select: {
                userId: true,
                id: true,
              },
            },
            comments: options?.includeComments
              ? {
                  select: {
                    id: true,
                  },
                  take: 3,
                }
              : false,
          },
          orderBy: { createdAt: 'desc' },
        })

        console.log('🔍 REPOSITORY Raw posts encontrados:', posts.length);
        if (posts.length > 0) {
          console.log('🔍 REPOSITORY First post details:', {
            id: posts[0].id,
            likesCount: posts[0].likes?.length,
            likes: posts[0].likes,
            currentUserId: options?.currentUserId
          });
        }

        this.logger.debug(
          `Encontrados ${posts.length} posts (página ${validatedPage})`,
        )
        
        
        return posts.map((post) => this.mapToDomainEntity(post, options?.currentUserId))
      },
      true,
    )
  }

  async findByUserId(
  userId: string,
  currentUserId?: string,  
  page?: number,
  pageSize?: number,
): Promise<Post[]> {
  return this.measureQuery(
    `findByUserId-${userId}`,
    async () => {
      const skip = page && pageSize ? (page - 1) * pageSize : undefined
      const take = pageSize || undefined



      const posts = await this.prisma.post.findMany({
        where: { userId },
        skip,
        take,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              profileImage: true,
            },
          },

          likes: {
            select: {
              userId: true,
              id: true,
            },
          },
          comments: {
            select: {
              id: true,
            },
          },
          poll: { include: { options: true, votes: true } },
        },
        orderBy: { createdAt: 'desc' },
      })



      return posts.map((post) => this.mapToDomainEntity(post, currentUserId))
    },
    true,
  )
}

  async findByCommunityId(
    communityId: string,
    currentUserId?: string,
    page?: number,
    pageSize?: number,
  ): Promise<Post[]> {
    return this.measureQuery(
      `findByCommunityId-${communityId}`,
      async () => {
        const skip = page && pageSize ? (page - 1) * pageSize : undefined
        const take = pageSize || undefined

        const posts = await this.prisma.post.findMany({
          where: { communityId },
          skip,
          take,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true,
              },
            },
            likes: {
              select: {
                userId: true,
              },
            },
            comments: {
              select: {
                id: true,
              },
            },
            poll: { include: { options: true, votes: true } },
          },
          orderBy: { createdAt: 'desc' },
        })

        return posts.map((post) => this.mapToDomainEntity(post, currentUserId))
      },
      true,
    )
  }

  async update(post: Post): Promise<Post> {
    return this.measureQuery(`update-${post.id}`, async () => {
      const existingPost = await this.prisma.post.findUnique({
        where: { id: post.id },
        select: { id: true },
      })

      if (!existingPost) {
        throw new NotFoundException(`Post com ID ${post.id} não encontrado`)
      }

      const updatedPost = await this.prisma.post.update({
        where: { id: post.id },
        data: {
          title: post.title,
          body: post.body,
          image: post.imageUrl,
          textColor: post.textColorValue,
          textAlign: post.textAlign,
          isItalic: post.isItalic,
          updatedAt: new Date(),
        },
        include: {
          likes: {
            select: {
              userId: true,
            },
          },
          comments: {
            select: {
              id: true,
            },
          },
          poll: { include: { options: true } },
        },
      })

      this.logger.log(`Post atualizado com sucesso: ${post.id}`)
      return this.mapToDomainEntity(updatedPost)
    })
  }

  async delete(id: string): Promise<void> {
    return this.measureQuery(`delete-${id}`, async () => {
      const existingPost = await this.prisma.post.findUnique({
        where: { id },
        select: { id: true, title: true, userId: true },
      })

      if (!existingPost) {
        throw new NotFoundException(`Post com ID ${id} não encontrado`)
      }

      this.logger.warn(
        `Post será deletado: ${id} (${existingPost.title}) ` +
          `por usuário sistema ` +
          `em ${new Date().toISOString()}`,
      )

      await this.prisma.post.delete({
        where: { id },
      })

      this.logger.warn(`Post deletado com sucesso: ${id}`)
    })
  }

  async deleteByUserId(userId: string, postId: string): Promise<void> {
    return this.measureQuery(`deleteByUserId-${postId}`, async () => {
      const existingPost = await this.prisma.post.findUnique({
        where: { id: postId },
        select: { id: true, userId: true, title: true },
      })

      if (!existingPost) {
        throw new NotFoundException(`Post com ID ${postId} não encontrado`)
      }

      if (existingPost.userId !== userId) {
        throw new Error(
          `Usuário ${userId} não tem permissão para deletar o post ${postId}`,
        )
      }

      this.logger.warn(
        `Post será deletado pelo próprio autor: ${postId} (${existingPost.title}) ` +
          `por usuário ${userId} em ${new Date().toISOString()}`,
      )

      await this.prisma.post.delete({
        where: { id: postId, userId: userId },
      })

      this.logger.warn(`Post deletado com sucesso pelo autor: ${postId}`)
    })
  }

  async existsById(id: string): Promise<boolean> {
    return this.measureQuery(`existsById-${id}`, async () => {
      const post = await this.prisma.post.findUnique({
        where: { id },
        select: { id: true },
      })
      return !!post
    })
  }

  async countByUserId(userId: string): Promise<number> {
    return this.measureQuery(
      `countByUserId-${userId}`,
      async () => {
        return this.prisma.post.count({
          where: { userId },
        })
      },
      true,
    )
  }

  async countByCommunityId(communityId: string): Promise<number> {
    return this.measureQuery(
      `countByCommunityId-${communityId}`,
      async () => {
        return this.prisma.post.count({
          where: { communityId },
        })
      },
      true,
    )
  }

  async getIndexHealth(): Promise<any> {
    const metrics = this.getMetrics()

    return {
      queryPerformance: {
        totalQueries: metrics.queryCount,
        averageTime: `${metrics.averageQueryTime.toFixed(2)}ms`,
        slowQueries: metrics.slowQueryCount,
        indexOptimizationRate: metrics.indexOptimizationRate,
      },
      recommendations: {
        needsIndexes: metrics.averageQueryTime > 100,
        hasSlowQueries: metrics.slowQueryCount > 0,
        indexCoverage:
          parseFloat(metrics.indexOptimizationRate) > 80
            ? 'good'
            : 'needs_improvement',
      },
      suggestedIndexes: [
        'CREATE INDEX idx_posts_user_community_created ON posts(userId, communityId, createdAt DESC);',
        'CREATE INDEX idx_posts_user_id ON posts(userId);',
        'CREATE INDEX idx_posts_community_id ON posts(communityId);',
        'CREATE INDEX idx_posts_created_at ON posts(createdAt DESC);',
        'CREATE INDEX idx_posts_user_created ON posts(userId, createdAt DESC);',
        'CREATE INDEX idx_posts_community_created ON posts(communityId, createdAt DESC);',
      ],
    }
  }

  private mapToDomainEntity(prismaPost: any, currentUserId?: string): Post {
    console.log('🔍 REPOSITORY DEBUG mapToDomainEntity:', {
      postId: prismaPost.id,
      currentUserId,
      totalLikes: prismaPost.likes?.length || 0,
      likesDetails: prismaPost.likes?.map(like => ({
        userId: like.userId,
        isCurrentUser: like.userId === currentUserId
      })),
      shouldBeLiked: currentUserId && prismaPost.likes?.some(like => like.userId === currentUserId)
    });

    const likesArray = Array.isArray(prismaPost.likes) ? prismaPost.likes : [];
    
    const stats: PostStats = {
      likeCount: likesArray.length,
      commentCount: prismaPost.comments ? prismaPost.comments.length : 0,
      isLiked: currentUserId 
        ? likesArray.some((like: any) => {
            const result = like.userId === currentUserId;
            console.log(`🔍 REPOSITORY Comparing: ${like.userId} === ${currentUserId} = ${result}`);
            return result;
          })
        : false,
    };

    console.log('✅ REPOSITORY Final stats:', stats);

    const user = prismaPost.user
      ? {
          id: prismaPost.user.id,
          name: prismaPost.user.name,
          profileImage: prismaPost.user.profileImage,
        }
      : undefined;

    const mappedPoll = prismaPost.poll
      ? Poll.restore(
          prismaPost.poll.id,
          prismaPost.poll.multi_choice,
          prismaPost.poll.post_id,
          prismaPost.poll.votes,
          prismaPost.poll.options,
        )
      : undefined;

    return Object.assign(
      Post.restore(
        prismaPost.id,
        prismaPost.title,
        prismaPost.body,
        prismaPost.userId,
        prismaPost.communityId,
        prismaPost.image,
        prismaPost.textColor,
        prismaPost.textAlign,
        prismaPost.isItalic,
        mappedPoll,
        stats,
        prismaPost.createdAt,
        prismaPost.updatedAt,
      ),
      user ? { user } : {},
    );
  }

  // ✅ MÉTODO TEMPORÁRIO PARA DEBUG
  async debugPostLikes(postId: string, userId: string): Promise<any> {
    const postWithLikes = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        likes: {
          where: { userId: userId },
          select: { userId: true, id: true }
        }
      }
    });

    console.log('🔍 DATABASE DEBUG:', {
      postId,
      userId, 
      hasLike: postWithLikes?.likes?.length > 0,
      likeDetails: postWithLikes?.likes
    });

    return postWithLikes;
  }
}