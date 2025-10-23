import { Inject, Injectable } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { PostRepository } from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PostResponse } from './find-all-posts.use-case'

export interface GetUserPostsInput {
  userId: string
  currentUserId?: string
  page?: number
  pageSize?: number
}

export interface GetUserPostsOutput {
  data: PostResponse[]
  total: number
}

@Injectable()
export class GetUserPostsUseCase
  implements UseCase<GetUserPostsInput, GetUserPostsOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(input: GetUserPostsInput): Promise<GetUserPostsOutput> {
    const posts = await this.postRepository.findByUserId(
      input.userId,
      input.currentUserId,
      input.page || 1,
      input.pageSize || 10,
    )

    const mapped = posts.map(post => this.mapPostToResponse(post, input.currentUserId))

    return {
      data: mapped,
      total: mapped.length,
    }
  }

  private mapPostToResponse(post: any, currentUserId?: string): PostResponse {
    // ✅ SOLUÇÃO: Usar type assertion para acessar propriedades privadas
    const postAny = post as any;
    
    // Acessar as propriedades privadas através do type assertion
    const stats = postAny._stats || {};
    const content = postAny._content || {};
    const contentValue = content._value || {};

    const isLiked = stats.isLiked || false;
    const likeCount = stats.likeCount || 0;
    const commentCount = stats.commentCount || 0;

    return {
      id: postAny._id,
      title: contentValue.title || '',
      body: contentValue.body || '',
      image: postAny._image,
      postType: postAny._postType || 'text',
      textColor: postAny._textColor,
      textAlign: postAny._textAlign,
      isItalic: postAny._isItalic || false,
      createdAt: postAny._createdAt,
      updatedAt: postAny._updatedAt,
      poll: postAny._poll ? {
        id: postAny._poll.id,
        postId: postAny._poll.postId,
        multi: postAny._poll.multi_choice,
        votes: postAny._poll.votes?.map((vote: any) => ({
          userId: vote.userId,
          postId: vote.postId,
          optionId: vote.optionId,
        })) || [],
        options: postAny._poll.options?.map((o: any) => ({
          id: o.id,
          name: o.name,
          votes: o.votes,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        })) || [],
        createdAt: postAny._poll.createdAt,
        updatedAt: postAny._poll.updatedAt,
      } : undefined,
      userId: postAny._userId,
      communityId: postAny._communityId,
      likeCount: likeCount,
      commentCount: commentCount,
      isLiked: isLiked,
      user: postAny.user, // ← Se existir no objeto
    };
  }
}