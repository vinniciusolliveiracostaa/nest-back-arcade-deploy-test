import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { LikeRepository } from "../../domain/repositories/like.repository";
import { LIKE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface UnlikePostInput {
  userId: string;
  postId: string;
}

export interface UnlikePostOutput {
  success: boolean;
  likesCount: number;
  message: string;
}

@Injectable()
export class UnlikePostUseCase
  implements UseCase<UnlikePostInput, UnlikePostOutput>
{
  constructor(
    @Inject(LIKE_REPOSITORY_TOKEN)
    private readonly likeRepository: LikeRepository
  ) {}

  async execute(input: UnlikePostInput): Promise<UnlikePostOutput> {
    const like = await this.likeRepository.findByUserAndPost(
      input.userId,
      input.postId
    );

    if (!like) {
      throw new NotFoundException("Curtida não encontrada");
    }

    // Deletar o like
    await this.likeRepository.deleteByUserAndPost(input.userId, input.postId);

    // Contar total de likes após deletar
    const likesCount = await this.likeRepository.countByPostId(input.postId);

    return {
      success: true,
      likesCount,
      message: "Curtida removida com sucesso",
    };
  }
}
