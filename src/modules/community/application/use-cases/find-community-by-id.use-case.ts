import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Community } from "../../domain/entities/community.entity";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { CommunityResponse } from "./find-all-communities.use-case";

export interface FindCommunityByIdInput {
  communityId: string;
}

export type FindCommunityByIdOutput = CommunityResponse;

@Injectable()
export class FindCommunityByIdUseCase
  implements UseCase<FindCommunityByIdInput, FindCommunityByIdOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository
  ) {}

  async execute(
    input: FindCommunityByIdInput
  ): Promise<FindCommunityByIdOutput> {
    const community = await this.communityRepository.findById(
      input.communityId
    );

    if (!community) {
      throw new NotFoundException(
        `Comunidade com ID ${input.communityId} não encontrada`
      );
    }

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
