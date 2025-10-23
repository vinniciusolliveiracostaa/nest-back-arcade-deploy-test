import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { Post } from '../../domain/entities/post.entity'
import { PostRepository } from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PollResponse } from './find-all-posts.use-case'

export interface FindPostByIdInput {
  postId: string
  currentUserId?: string
}

export interface FindPostByIdOutput {
  id: string
  title: string
  body: string
  image?: string
  postType: string
  textColor?: string
  textAlign?: string
  isItalic: boolean
  createdAt: Date
  updatedAt: Date
  userId: string
  poll?: PollResponse
  communityId?: string
  likeCount: number
  commentCount: number
  isLiked: boolean
}

@Injectable()
export class FindPostByIdUseCase
  implements UseCase<FindPostByIdInput, FindPostByIdOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(input: FindPostByIdInput): Promise<FindPostByIdOutput> {
    const post = await this.postRepository.findById(
      input.postId,
      input.currentUserId,
    )

    if (!post) {
      throw new NotFoundException(`Post com ID ${input.postId} não encontrado`)
    }

    return {
      id: post.id,
      title: post.title,
      body: post.body,
      image: post.imageUrl,
      postType: post.postType,
      textColor: post.textColorValue,
      textAlign: post.textAlign,
      isItalic: post.isItalic,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      poll: post.poll
        ? {
            id: post.poll.id,
            postId: post.poll.postId,
            multi: post.poll.multi_choice,
            votes: post.poll.votes.map((vote) => ({
              userId: vote.userId,
              postId: vote.postId,
              pollId: vote.pollId,
              optionId: vote.optionId,
            })),
            options:
              post.poll.options?.map((o) => ({
                id: o.id,
                name: o.name,
                votes: o.votes,
                createdAt: o.createdAt,
                updatedAt: o.updatedAt,
              })) || [],

            createdAt: post.poll.createdAt,
            updatedAt: post.poll.updatedAt,
          }
        : undefined,
      userId: post.userId,
      communityId: post.communityId,
      likeCount: post.likeCount,
      commentCount: post.commentCount,
      isLiked: post.isLiked,
    }
  }
}
