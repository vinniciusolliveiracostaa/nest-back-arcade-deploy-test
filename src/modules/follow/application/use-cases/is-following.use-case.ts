import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import { FOLLOW_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { IsFollowingResponseDto } from "../../presentation/dtos/is-following-response.dto";

interface IsFollowingRequest {
  currentUserId: string;
  targetUserId: string;
}

@Injectable()
export class IsFollowingUseCase
  implements UseCase<IsFollowingRequest, IsFollowingResponseDto>
{
  constructor(
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository
  ) {}

  async execute(request: IsFollowingRequest): Promise<IsFollowingResponseDto> {
    const { currentUserId, targetUserId } = request;

    // Buscar na tabela follows onde followerId = currentUserId e followedId = targetUserId
    const followRelation =
      await this.followRepository.findByFollowingAndFollowed(
        currentUserId,
        targetUserId
      );

    // Se existe a relação, retorna true com a data
    if (followRelation) {
      return IsFollowingResponseDto.createFollowing(followRelation.createdAt);
    }

    // Se não existe, retorna false
    return IsFollowingResponseDto.createNotFollowing();
  }
}
