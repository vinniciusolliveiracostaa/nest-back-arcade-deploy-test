import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { LikeRepository } from "../../domain/repositories/like.repository";
import { LIKE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetPostLikesInput {
  postId: string;
}

export interface LikeResponse {
  id: string;
  user: {
    id: string;
    name: string;
    profileImage?: string;
  };
  createdAt: Date;
}

export type GetPostLikesOutput = {
  likes: LikeResponse[];
  total: number;
};

@Injectable()
export class GetPostLikesUseCase
  implements UseCase<GetPostLikesInput, GetPostLikesOutput>
{
  constructor(
    @Inject(LIKE_REPOSITORY_TOKEN)
    private readonly likeRepository: LikeRepository
  ) {}

  async execute(input: GetPostLikesInput): Promise<GetPostLikesOutput> {
    const likes = await this.likeRepository.findByPostId(input.postId);

    return {
      likes: likes.map((like) => ({
        id: like.id,
        user: {
          id: like.userId,
          name: "Usuário",
          profileImage: undefined,
        },
        createdAt: like.createdAt,
      })),
      total: likes.length,
    };
  }
}
