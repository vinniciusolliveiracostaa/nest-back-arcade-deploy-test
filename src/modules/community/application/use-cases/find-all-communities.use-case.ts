import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Community } from "../../domain/entities/community.entity";
import {
  CommunityRepository,
  FindCommunitiesOptions,
} from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface FindAllCommunitiesInput {
  category?: string;
  isPublic?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CommunityResponse {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  category: string;
  isPublic: boolean;
  createdByUserId: string;
  membersCount: number;
  postsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type FindAllCommunitiesOutput = CommunityResponse[];

@Injectable()
export class FindAllCommunitiesUseCase
  implements UseCase<FindAllCommunitiesInput, FindAllCommunitiesOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository
  ) {}

  async execute(
    input: FindAllCommunitiesInput
  ): Promise<FindAllCommunitiesOutput> {
    const options: FindCommunitiesOptions = {
      category: input.category,
      isPublic: input.isPublic,
      page: input.page || 1,
      pageSize: input.pageSize || 10,
      includeMemberCounts: true,
      includePostCounts: true,
    };

    const communities = await this.communityRepository.findAll(options);

    return communities.map(this.mapCommunityToResponse);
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
    };
  }
}
