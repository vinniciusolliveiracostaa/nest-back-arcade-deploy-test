import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import { FOLLOW_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface UnfollowUserInput {
  followingUserId: string;
  followedUserId: string;
}

export interface UnfollowUserOutput {
  message: string;
}

@Injectable()
export class UnfollowUserUseCase
  implements UseCase<UnfollowUserInput, UnfollowUserOutput>
{
  constructor(
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository
  ) {}

  async execute(input: UnfollowUserInput): Promise<UnfollowUserOutput> {
    const { followingUserId, followedUserId } = input;

    // Check if follow exists
    const existingFollow =
      await this.followRepository.existsByFollowingAndFollowed(
        followingUserId,
        followedUserId
      );

    if (!existingFollow) {
      throw new NotFoundException("You are not following this user");
    }

    // Delete the follow
    await this.followRepository.delete(followingUserId, followedUserId);

    return {
      message: "User unfollowed successfully",
    };
  }
}
