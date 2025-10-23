import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import { FOLLOW_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetMutualFollowersInput {
  userId: string;
}

export interface MutualFollowerData {
  id: string;
  followingUserId: string;
  followedUserId: string;
  createdAt: Date;
}

export interface GetMutualFollowersOutput {
  mutualFollowers: MutualFollowerData[];
  total: number;
}

@Injectable()
export class GetMutualFollowersUseCase
  implements UseCase<GetMutualFollowersInput, GetMutualFollowersOutput>
{
  constructor(
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository
  ) {}

  async execute(
    input: GetMutualFollowersInput
  ): Promise<GetMutualFollowersOutput> {
    const { userId } = input;

    const mutualFollowers =
      await this.followRepository.getMutualFollowers(userId);

    return {
      mutualFollowers: mutualFollowers.map((follow) => ({
        id: follow.id,
        followingUserId: follow.followerId,
        followedUserId: follow.followedId,
        createdAt: follow.createdAt,
      })),
      total: mutualFollowers.length,
    };
  }
}
