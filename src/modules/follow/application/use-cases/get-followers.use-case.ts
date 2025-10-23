import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import { FOLLOW_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetFollowersInput {
  userId: string;
  page?: number;
  pageSize?: number;
}

export interface FollowerData {
  id: string;
  followingUserId: string;
  followedUserId: string;
  createdAt: Date;
}

export interface GetFollowersOutput {
  followers: FollowerData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class GetFollowersUseCase
  implements UseCase<GetFollowersInput, GetFollowersOutput>
{
  constructor(
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository
  ) {}

  async execute(input: GetFollowersInput): Promise<GetFollowersOutput> {
    const { userId, page = 1, pageSize = 10 } = input;

    const offset = (page - 1) * pageSize;

    const [followers, count] = await Promise.all([
      this.followRepository.findFollowersByUserId(userId, offset, pageSize),
      this.followRepository.countFollowersByUserId(userId),
    ]);

    const totalPages = Math.ceil(count / pageSize);

    return {
      followers: followers.map((follow) => ({
        id: follow.id,
        followingUserId: follow.followerId,
        followedUserId: follow.followedId,
        createdAt: follow.createdAt,
      })),
      total: count,
      page,
      pageSize,
      totalPages,
    };
  }
}
