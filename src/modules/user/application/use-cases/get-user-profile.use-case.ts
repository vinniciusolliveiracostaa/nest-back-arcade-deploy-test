import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { USER_PROFILE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { NotFoundError } from "../../../../shared/domain/errors/domain.error";

export interface GetUserProfileInput {
  userId: string;
}

export interface GetUserProfileOutput {
  id: string;
  name: string;
  email: string;
  profileImage?: string;
  bannerImage?: string;
  description?: string;
  isEmailConfirmed: boolean;
  stats?: {
    postsCount: number;
    followersCount: number;
    followingCount: number;
  };
  createdAt: Date;
}

@Injectable()
export class GetUserProfileUseCase
  implements UseCase<GetUserProfileInput, GetUserProfileOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository
  ) {}

  async execute(input: GetUserProfileInput): Promise<GetUserProfileOutput> {
    const userProfile = await this.userProfileRepository.findById(input.userId);

    if (!userProfile) {
      throw new NotFoundError("Usuário não encontrado");
    }

    return {
      id: userProfile.id,
      name: userProfile.name,
      email: userProfile.email.toString(),
      profileImage: userProfile.profileImage?.toString(),
      bannerImage: userProfile.bannerImage?.toString(),
      description: userProfile.description?.toString(),
      isEmailConfirmed: userProfile.isEmailConfirmed,
      stats: userProfile.stats,
      createdAt: userProfile.createdAt,
    };
  }
}
