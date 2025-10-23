import { Inject, Injectable, ConflictException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Follow } from "../../domain/entities/follow.entity";
import { FollowRepository } from "../../domain/repositories/follow.repository";
import { CreateNotificationUseCase } from "../../../firebase-notification/application/use-cases/create-notification.use-case";
import { TargetType, NotificationType } from "../../../firebase-notification/domain/entities/notification.entity";
import { FOLLOW_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface FollowUserInput {
  followingUserId: string;
  followedUserId: string;
}

export interface FollowUserOutput {
  id: string;
  followingUserId: string;
  followedUserId: string;
  createdAt: Date;
  message: string;
}

@Injectable()
export class FollowUserUseCase
  implements UseCase<FollowUserInput, FollowUserOutput>
{
  constructor(
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository,
    private readonly createNotification: CreateNotificationUseCase,
  ) {}

  async execute(input: FollowUserInput): Promise<FollowUserOutput> {
    const { followingUserId, followedUserId } = input;

    // Check if already following
    const existingFollow =
      await this.followRepository.existsByFollowingAndFollowed(
        followingUserId,
        followedUserId
      );

    if (existingFollow) {
      throw new ConflictException("Already following this user");
    }

    // Create new follow
    const follow = Follow.create({
      followerId: followingUserId,
      followedId: followedUserId,
    });

    const savedFollow = await this.followRepository.save(follow);

    // NOTIFICAR O USUÁRIO SEGUIDO
    this.notifyFollowedUser(followedUserId, followingUserId)
      .catch(error => {
        console.error(`Erro ao notificar usuário seguido ${followedUserId}:`, error)
      });

    return {
      id: savedFollow.id,
      followingUserId: savedFollow.followerId,
      followedUserId: savedFollow.followedId,
      createdAt: savedFollow.createdAt,
      message: "User followed successfully",
    };
  }

  private async notifyFollowedUser(
    followedUserId: string,
    followerId: string,
  ): Promise<void> {
    try {
      await this.createNotification.execute({
        targetId: followedUserId,
        targetType: TargetType.USER,
        type: NotificationType.NEW_FOLLOWER,
        content: 'começou a te seguir',
        senderId: followerId,
        entityId: followerId,
        entityType: 'USER',
      });

      console.log(`Notificação de novo seguidor enviada para ${followedUserId}`);
    } catch (error) {
      console.error('Erro ao notificar usuário seguido:', error);
      throw error;
    }
  }
}