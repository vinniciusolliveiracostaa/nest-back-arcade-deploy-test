import { Inject, Injectable } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import {
  PostRepository,
  FindPostsOptions,
} from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PostResponse } from './find-all-posts.use-case'

export interface GetCommunityFeedInput {
  communityId: string
  userId?: string
  page?: number
  pageSize?: number
  currentUserId: string
}

export type GetCommunityFeedOutput = PostResponse[]

@Injectable()
export class GetCommunityFeedUseCase
  implements UseCase<GetCommunityFeedInput, GetCommunityFeedOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(input: GetCommunityFeedInput): Promise<GetCommunityFeedOutput> {
    const options: FindPostsOptions = {
      communityId: input.communityId,
      page: input.page || 1,
      pageSize: input.pageSize || 10,
      includeLikes: true,
      includeComments: true,
    }

    const posts = await this.postRepository.findAll(options)

    return posts.map(this.mapPostToResponse)
  }

  private mapPostToResponse(post: any): PostResponse {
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
      user: post.user,
    }
  }
}
