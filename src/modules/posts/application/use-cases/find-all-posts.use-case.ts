import { Inject, Injectable } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { Post } from '../../domain/entities/post.entity'
import {
  PostRepository,
  FindPostsOptions,
} from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { Poll, Vote } from '../../domain/entities/poll.entity'
import { VoteForPollOutput } from './votefor-poll.use-case'
export interface OptionResponse {
  id: string
  name: string
  votes: number
  createdAt: Date
  updatedAt: Date
}
export interface PollResponse {
  id: string
  postId: string
  multi: boolean
  options: OptionResponse[]
  votes: VoteForPollOutput[]
  createdAt: Date
  updatedAt: Date
}
export interface FindAllPostsInput {
  userId?: string
  communityId?: string
  currentUserId?: string
  page?: number
  pageSize?: number
}

export interface PostResponse {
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
  communityId?: string
  likeCount: number
  commentCount: number
  isLiked: boolean
  poll?: PollResponse
  user?: {
    id: string
    name: string
    profileImage?: string
  }
}

export type FindAllPostsOutput = PostResponse[]

@Injectable()
export class FindAllPostsUseCase
  implements UseCase<FindAllPostsInput, FindAllPostsOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(input: FindAllPostsInput): Promise<FindAllPostsOutput> {
    const options: FindPostsOptions = {
      userId: input.userId,
      communityId: input.communityId,
      page: input.page || 1,
      pageSize: input.pageSize || 10,
      includeLikes: true,
      includeComments: true,
    }

    const posts = await this.postRepository.findAll(options)

    return posts.map(this.mapPostToResponse)
  }

  private mapPostToResponse(post: Post): PostResponse {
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
      userId: post.userId,
      poll: post.poll
        ? {
            id: post.poll.id,
            postId: post.poll.postId,
            multi: post.poll.multi_choice,
            votes:
              post.poll.votes?.map((vote) => ({
                optionId: vote.optionId,
                postId: vote.postId,
                pollId: vote.pollId,
                userId: vote.userId,
              })) || [],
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
      communityId: post.communityId,
      likeCount: post.likeCount,
      commentCount: post.commentCount,
      isLiked: post.isLiked,
      user: (post as any).user,
    }
  }
}
