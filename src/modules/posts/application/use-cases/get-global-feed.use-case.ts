import { Inject, Injectable } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { PostRepository, FindPostsOptions } from '../../domain/repositories/post.repository'
import { POST_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PostResponse } from './find-all-posts.use-case'
import { isPostLikedByUser } from 'src/modules/shared/utils/isliked.util'

export interface GetGlobalFeedInput {
  userId?: string       // opcional, se você quiser
  currentUserId?: string // ADICIONE ESTA LINHA
  page?: number
  pageSize?: number
}

export interface GetGlobalFeedOutput {
  data: PostResponse[]
  total: number
}

@Injectable()
export class GetGlobalFeedUseCase
  implements UseCase<GetGlobalFeedInput, GetGlobalFeedOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(input: GetGlobalFeedInput): Promise<GetGlobalFeedOutput> {
  const options: FindPostsOptions = {
    page: input.page || 1,
    pageSize: input.pageSize || 10,
    includeLikes: true,
    includeComments: true,
    currentUserId: input.currentUserId, // ← ADICIONE ESTA LINHA
  }

  const posts = await this.postRepository.findAll(options)
  const mapped = posts.map(post => this.mapPostToResponse(post, input.currentUserId))

  return {
    data: mapped,
    total: mapped.length,
  }
}

private mapPostToResponse(post: any, currentUserId?: string): PostResponse {
  // ❌ ANTES: const isLiked = isPostLikedByUser(post.likes, currentUserId);
  // ✅ DEPOIS: Use post.isLiked que já vem calculado do repositório
  const isLiked = post.isLiked || false;

  const mappedPoll = post.poll
    ? {
        id: post.poll.id,
        multi: post.poll.multi_choice,
        postId: post.poll.postId,
        createdAt: post.poll.createdAt,
        updatedAt: post.poll.updatedAt,
        options: post.poll.options?.map(o => ({
          id: o.id,
          name: o.name,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
          votes: o.votes?.length || 0,
        })) || [],
        votes: post.poll.votes?.map(v => ({
          userId: v.userId,
          postId: v.postId,
          optionId: v.optionId,
        })) || [],
      }
    : undefined;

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
    poll: mappedPoll,
    userId: post.userId,
    communityId: post.communityId,
    likeCount: post.likeCount || 0,
    commentCount: post.commentCount || 0,
    isLiked, // ← Agora usando post.isLiked
    user: post.user
      ? {
          id: post.user.id,
          name: post.user.name,
          profileImage: post.user.profileImage,
        }
      : undefined,
  };
}}