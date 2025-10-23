import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { Poll, Vote } from '../../domain/entities/poll.entity'
import { PollRepository } from '../../domain/repositories/poll.repository'
import { OptionRepository } from '../../domain/repositories/option.repository'
import {
  OPTION_REPOSITORY_TOKEN,
  POLL_REPOSITORY_TOKEN,
  VOTE_REPOSITORY_TOKEN,
} from '../../domain/repositories/tokens'
import { PollResponse } from './find-all-posts.use-case'
import { VoteRepository } from '../../domain/repositories/vote.repository'

export interface VoteForPollInput {
  postId: string
  userId: string
  optionId: string
}
export interface VoteForPollOutput {
  postId: string
  userId: string
  optionId: string
  pollId: string
}

@Injectable()
export class VoteForPollUseCase
  implements UseCase<VoteForPollInput, PollResponse>
{
  constructor(
    @Inject(POLL_REPOSITORY_TOKEN)
    private readonly pollRepository: PollRepository,
    @Inject(VOTE_REPOSITORY_TOKEN)
    private readonly voteRepository: VoteRepository,
  ) {}

  async execute(input: VoteForPollInput): Promise<PollResponse> {
    // Incrementa votos
    const poll = await this.pollRepository.incrementVotes(input.optionId)
    await this.voteRepository.save(
      Vote.create(input.userId, input.postId, poll.id, input.optionId),
    )
    const votes = await this.voteRepository.findByPostId(input.postId)
    // Recupera enquete votos
    if (!poll)
      throw new NotFoundException(
        `Enquete com ID ${input.optionId} não encontrada`,
      )
    return {
      id: poll.id,
      createdAt: poll.createdAt,
      updatedAt: poll.updatedAt,
      multi: poll.multi_choice,
      postId: poll.postId,
      votes: votes.map((vote) => ({
        userId: vote.userId,
        postId: vote.postId,
        optionId: vote.optionId,
        pollId: vote.pollId,
      })),
      options:
        poll.options?.map((o) => ({
          id: o.id,
          name: o.name,
          votes: o.votes,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        })) || [],
    }
  }
}
