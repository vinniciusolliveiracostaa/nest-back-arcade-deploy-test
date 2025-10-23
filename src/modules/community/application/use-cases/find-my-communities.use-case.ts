import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { Community } from '../../domain/entities/community.entity'
import { CommunityRepository } from '../../domain/repositories/community.repository'
import { COMMUNITY_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { CommunityResponse } from './find-all-communities.use-case'

export interface FindMyCommunitiesInput {
  userId: string
}

export type FindMyCommunitiesOutput = CommunityResponse[]

@Injectable()
export class FindMyCommunitiesUseCase
  implements UseCase<FindMyCommunitiesInput, FindMyCommunitiesOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
  ) {}

  async execute(
    input: FindMyCommunitiesInput,
  ): Promise<FindMyCommunitiesOutput> {
    const communities = await this.communityRepository.findByUserId(
      input.userId,
    )

    if (communities.length == 0) {
      throw new NotFoundException(
        `Usuario com ID ${input.userId} não é membro de nenhuma comunidade.`,
      )
    }

    return communities.map(this.mapCommunityToResponse)
  }
  private mapCommunityToResponse(community: Community): CommunityResponse {
    return {
      id: community.id,
      name: community.name,
      description: community.description,
      imageUrl: community.imageUrl,
      category: community.category,
      isPublic: community.isPublic,
      createdByUserId: community.createdByUserId,
      membersCount: community.membersCount,
      postsCount: community.postsCount,
      createdAt: community.createdAt,
      updatedAt: community.updatedAt,
    }
  }
}
