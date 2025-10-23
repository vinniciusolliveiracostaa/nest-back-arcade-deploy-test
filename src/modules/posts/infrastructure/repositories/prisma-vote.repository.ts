import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../prisma/prisma.service'
import { Like } from '../../domain/entities/like.entity'
import { Poll, Vote } from '../../domain/entities/poll.entity'
import { Option } from '../../domain/entities/option.entity'
import { VoteRepository } from '../../domain/repositories/vote.repository'

@Injectable()
export class PrismaVoteRepository implements VoteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(vote: Vote): Promise<Vote> {
    const createdVote = await this.prisma.votes.create({
      data: {
        id: vote.id,
        post_id: vote.postId,
        user_id: vote.userId,
        option_id: vote.optionId,
        poll_id: vote.pollId,
      },
    })
    return this.mapToDomainEntity(createdVote)
  }

  async findById(id: string): Promise<Vote | null> {
    const vote = await this.prisma.votes.findUnique({
      where: { id },
    })

    if (!vote) {
      return null
    }

    return this.mapToDomainEntity(vote)
  }

  async findByPostId(postId: string): Promise<Vote[] | null> {
    const votes = await this.prisma.votes.findMany({
      where: { post_id: postId },
    })
    if (!votes) {
      return null
    }

    return votes.map((vote) => this.mapToDomainEntity(vote))
  }

  async existsByPost(id: string, postId: string): Promise<boolean> {
    const vote = await this.prisma.poll.findFirst({
      where: { post_id: postId, id: id },
      select: { id: true },
    })
    return !!vote
  }

  private mapToDomainEntity(prismaVote: any): Vote {
    return Vote.restore(
      prismaVote.id,
      prismaVote.user_id,
      prismaVote.post_id,
      prismaVote.option_id,
      prismaVote.created_at,
      prismaVote.updated_at,
    )
  }
}
