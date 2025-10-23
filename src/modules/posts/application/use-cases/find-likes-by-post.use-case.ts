import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Like } from "../../domain/entities/like.entity";
import { LikeRepository } from "../../domain/repositories/like.repository";
import { LIKE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface FindLikesByPostInput {
  postId: string;
}

export interface LikeResponse {
  id: string;
  userId: string;
  postId: string;
  createdAt: Date;
}

export type FindLikesByPostOutput = LikeResponse[];

@Injectable()
export class FindLikesByPostUseCase
  implements UseCase<FindLikesByPostInput, FindLikesByPostOutput>
{
  constructor(
    @Inject(LIKE_REPOSITORY_TOKEN)
    private readonly likeRepository: LikeRepository
  ) {}

  async execute(input: FindLikesByPostInput): Promise<FindLikesByPostOutput> {
    const likes = await this.likeRepository.findByPostId(input.postId);

    return likes.map(this.mapLikeToResponse);
  }

  private mapLikeToResponse(like: Like): LikeResponse {
    return {
      id: like.id,
      userId: like.userId,
      postId: like.postId,
      createdAt: like.createdAt,
    };
  }
}
