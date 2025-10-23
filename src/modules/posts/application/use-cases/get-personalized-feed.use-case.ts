import { Inject, Injectable } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { PostRepository, FindPostsOptions } from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PostResponse } from './find-all-posts.use-case'
import { isPostLikedByUser } from 'src/modules/shared/utils/isliked.util'

export interface GetPersonalizedFeedInput {
  userId: string
  page?: number
  pageSize?: number
}

export interface GetPersonalizedFeedOutput {
  data: PostResponse[]
  total: number
}

@Injectable()
export class GetPersonalizedFeedUseCase
  implements UseCase<GetPersonalizedFeedInput, GetPersonalizedFeedOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  // get-personalized-feed.use-case.ts
async execute(input: GetPersonalizedFeedInput): Promise<GetPersonalizedFeedOutput> {
  const options: FindPostsOptions = {
    userId: input.userId,
    page: input.page || 1,
    pageSize: input.pageSize || 10,
    includeLikes: true,
    includeComments: true,
    currentUserId: input.userId, // ← ADICIONE ESTA LINHA
  }

  const posts = await this.postRepository.findAll(options)
  const mapped = posts.map(post => this.mapPostToResponse(post, input.userId))

  return {
    data: mapped,
    total: mapped.length,
  }
}

private mapPostToResponse(post: any, currentUserId?: string): PostResponse {
  console.log("Post completo:", post);
  
  // ✅ ACESSANDO através da propriedade _stats
  const isLiked = post._stats?.isLiked || false;
  const likeCount = post._stats?.likeCount || 0;
  const commentCount = post._stats?.commentCount || 0;

  console.log('🔍 DEBUG Stats:', {
    isLiked: post._stats?.isLiked,
    likeCount: post._stats?.likeCount,
    commentCount: post._stats?.commentCount
  });

  return {
    id: post._id,
    title: post._content?._value?.title || '',
    body: post._content?._value?.body || '',
    image: post._image,
    postType: post._postType, // ← verifique se existe essa propriedade
    textColor: post._textColor,
    textAlign: post._textAlign,
    isItalic: post._isItalic,
    poll: post._poll ? {
      id: post._poll.id,
      postId: post._poll.postId,
      multi: post._poll.multi_choice,
      votes: post._poll.votes?.map(v => ({
        userId: v.userId,
        postId: v.postId,
        optionId: v.optionId,
      })) || [],
      options: post._poll.options?.map(o => ({
        id: o.id,
        name: o.name,
        votes: o.votes,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      })) || [],
      createdAt: post._poll.createdAt,
      updatedAt: post._poll.updatedAt,
    } : undefined,
    createdAt: post._createdAt,
    updatedAt: post._updatedAt,
    userId: post._userId,
    communityId: post._communityId,
    likeCount: likeCount,
    commentCount: commentCount,
    isLiked: isLiked,
    user: post.user,
  };
}}