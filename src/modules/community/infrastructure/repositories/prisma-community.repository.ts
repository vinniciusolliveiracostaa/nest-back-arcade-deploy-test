import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../prisma/prisma.service'
import {
  Community,
  CommunityStats,
} from '../../domain/entities/community.entity'
import {
  CommunityRepository,
  FindCommunitiesOptions,
} from '../../domain/repositories/community.repository'

@Injectable()
export class PrismaCommunityRepository implements CommunityRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(community: Community): Promise<Community> {
    const data = {
      id: community.id,
      name: community.name,
      description: community.description,
      imageUrl: community.imageUrl,
      category: community.category,
      isPublic: community.isPublic,
      createdByUserId: community.createdByUserId,
    }

    const createdCommunity = await this.prisma.community.create({
      data,
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
    })

    return this.mapToDomainEntity(createdCommunity)
  }

  async findById(id: string): Promise<Community | null> {
    const community = await this.prisma.community.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
    })

    if (!community) {
      return null
    }

    return this.mapToDomainEntity(community)
  }

  async findAll(options?: FindCommunitiesOptions): Promise<Community[]> {
    const where: any = {}

    if (options?.category) {
      where.category = options.category
    }

    if (options?.isPublic !== undefined) {
      where.isPublic = options.isPublic
    }

    const skip =
      options?.page && options?.pageSize
        ? (options.page - 1) * options.pageSize
        : undefined

    const take = options?.pageSize || undefined

    const communities = await this.prisma.community.findMany({
      where,
      skip,
      take,
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return communities.map((community) => this.mapToDomainEntity(community))
  }

  async findByUserId(userId: string): Promise<Community[]> {
    const communities = await this.prisma.community.findMany({
      where: {
        members: {
          some: {
            userId: userId,
          },
        },
      },
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return communities.map((community) => this.mapToDomainEntity(community))
  }

  async findByCategory(category: string): Promise<Community[]> {
    const communities = await this.prisma.community.findMany({
      where: { category },
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return communities.map((community) => this.mapToDomainEntity(community))
  }

  async update(community: Community): Promise<Community> {
    const updatedCommunity = await this.prisma.community.update({
      where: { id: community.id },
      data: {
        name: community.name,
        description: community.description,
        imageUrl: community.imageUrl,
        category: community.category,
        isPublic: community.isPublic,
        updatedAt: new Date(),
      },
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
    })

    return this.mapToDomainEntity(updatedCommunity)
  }

  async delete(id: string): Promise<void> {
    await this.prisma.community.delete({
      where: { id },
    })
  }

  async existsById(id: string): Promise<boolean> {
    const community = await this.prisma.community.findUnique({
      where: { id },
      select: { id: true },
    })
    return !!community
  }

  async existsByName(name: string): Promise<boolean> {
    const community = await this.prisma.community.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    })
    return !!community
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.community.count({
      where: {
        members: {
          some: {
            userId: userId,
          },
        },
      },
    })
  }

  async searchByName(
    searchTerm: string,
    limit: number = 10,
  ): Promise<Community[]> {
    const communities = await this.prisma.community.findMany({
      where: {
        name: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      take: limit,
      include: {
        _count: {
          select: {
            members: true,
            posts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return communities.map((community) => this.mapToDomainEntity(community))
  }

  private mapToDomainEntity(prismaCommunity: any): Community {
    const stats: CommunityStats = {
      membersCount: prismaCommunity._count?.members || 0,
      postsCount: prismaCommunity._count?.posts || 0,
    }

    return Community.restore(
      prismaCommunity.id,
      prismaCommunity.name,
      prismaCommunity.category,
      prismaCommunity.createdByUserId,
      prismaCommunity.description,
      prismaCommunity.imageUrl,
      !prismaCommunity.isPublic,
      stats.membersCount,
      prismaCommunity.createdAt,
      prismaCommunity.updatedAt,
    )
  }
}
