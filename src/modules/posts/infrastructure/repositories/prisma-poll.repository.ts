import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../prisma/prisma.service'
import { Like } from '../../domain/entities/like.entity'
import { PollRepository } from '../../domain/repositories/poll.repository'
import { Poll } from '../../domain/entities/poll.entity'
import { Option } from '../../domain/entities/option.entity'

@Injectable()
export class PrismaPollRepository implements PollRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(poll: Poll): Promise<Poll> {
    const createdPoll = await this.prisma.poll.create({
      data: {
        id: poll.id,
        multi_choice: poll.multi_choice,
        post_id: poll.postId,
        options: {
          create: poll.options.map((o) => ({
            id: o.id,
            name: o.name,
            poll_id: createdPoll.id,
            votes: o.votes,
          })),
        },
      },
    })
    const options = await this.prisma.option.findMany({
      where: { poll_id: createdPoll.id },
    })
    const returnPoll = await this.prisma.poll.findUnique({
      where: { id: createdPoll.id },
      include: { options: true },
    })
    return this.mapToDomainEntity(returnPoll)
  }

  async findById(id: string): Promise<Poll | null> {
    const poll = await this.prisma.poll.findUnique({
      where: { id },
      include: { options: true, votes: true },
    })

    if (!poll) {
      return null
    }

    return this.mapToDomainEntity(poll)
  }

  async findByPostId(postId: string): Promise<Poll | null> {
    const polls = await this.prisma.poll.findMany({
      where: { post_id: postId },
      include: { options: true, votes: true },
    })
    const pollsId = polls.map((poll) => poll.id)
    if (!polls) {
      return null
    }

    return this.mapToDomainEntity(polls)
  }

  async delete(id: string): Promise<void> {
    await this.prisma.poll.delete({
      where: { id },
    })
  }

  async existsByPost(postId: string): Promise<boolean> {
    const like = await this.prisma.poll.findFirst({
      where: { post_id: postId },
      select: { id: true },
    })
    return !!like
  }
  async incrementVotes(optionId: string): Promise<Poll | null> {
    const targetOption = await this.prisma.option.findUnique({
      where: { id: optionId },
    })
    const newOption = {
      name: targetOption.name,
      created_at: targetOption.created_at,
      id: targetOption.id,
      poll_id: targetOption.poll_id,
      votes: targetOption.votes + 1,
    }
    const updatedOption = await this.prisma.option.update({
      where: { id: optionId },
      data: newOption,
    })
    const poll = await this.prisma.poll.findUnique({
      where: { id: updatedOption.poll_id },
      select: {
        id: true,
        created_at: true,
        multi_choice: true,
        post_id: true,
        options: true,
      },
    })

    return this.mapToDomainEntity(poll)
  }

  private mapToDomainEntity(prismaPoll: any): Poll {
    return Poll.restore(
      prismaPoll.id,
      prismaPoll.multi_choice,
      prismaPoll.post_id,
      prismaPoll.options.map(this.mapToDomainEntityOption),
      prismaPoll.created_at,
      prismaPoll.updated_at,
    )
  }
  private mapToDomainEntityOption(prismaOption: any): Option {
    return Option.restore(
      prismaOption.id,
      prismaOption.name,
      prismaOption.poll_id,
      prismaOption.votes,
      prismaOption.created_at,
      prismaOption.updated_at,
    )
  }
}
