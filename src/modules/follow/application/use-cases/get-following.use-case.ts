import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import { FOLLOW_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetFollowingInput {
  userId: string;
  page?: number;
  pageSize?: number;
}

export interface FollowingData {
  id: string;
  followingUserId: string;
  followedUserId: string;
  createdAt: Date;
}

export interface GetFollowingOutput {
  following: FollowingData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class GetFollowingUseCase
  implements UseCase<GetFollowingInput, GetFollowingOutput>
{
  constructor(
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository
  ) {}

  async execute(input: GetFollowingInput): Promise<GetFollowingOutput> {
    const { userId, page = 1, pageSize = 10 } = input;

    const offset = (page - 1) * pageSize;

    const [following, count] = await Promise.all([
      this.followRepository.findFollowingByUserId(userId, offset, pageSize),
      this.followRepository.countFollowingByUserId(userId),
    ]);

    const totalPages = Math.ceil(count / pageSize);

    return {
      following: following.map((follow) => ({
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
