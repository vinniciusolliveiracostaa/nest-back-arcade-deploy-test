import { Inject, Injectable } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { PostRepository } from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PostResponse } from './find-all-posts.use-case'

export interface GetMyPostsInput {
  userId: string
  page?: number
  pageSize?: number
}

export type GetMyPostsOutput = PostResponse[]

@Injectable()
export class GetMyPostsUseCase
  implements UseCase<GetMyPostsInput, GetMyPostsOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(input: GetMyPostsInput): Promise<GetMyPostsOutput> {
    const posts = await this.postRepository.findByUserId(
      input.userId,
      input.userId, // currentUserId é o mesmo para ver se curtiu seus próprios posts
      input.page || 1,
      input.pageSize || 10,
    )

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
      userId: post.userId,
      communityId: post.communityId,
      likeCount: post.likeCount,
      commentCount: post.commentCount,
      isLiked: post.isLiked,
    }
  }
}
