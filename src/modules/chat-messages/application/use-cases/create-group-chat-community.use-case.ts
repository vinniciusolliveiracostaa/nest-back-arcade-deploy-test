import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChat } from "../../domain/entities/group-chat.entity";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { ChatImageUploadService } from "../../domain/services/chat-image-upload.service";
import {
  GROUP_CHAT_REPOSITORY_TOKEN,
  CHAT_IMAGE_UPLOAD_SERVICE_TOKEN,
} from "../../domain/repositories/tokens";
import { HybridUploadAdapterService } from "src/modules/cloudinarys/infrastructure/services/hybrid-upload-adapter.service";

export interface CreateGroupChatCommunityInput {
  name: string;
  description?: string;
  isPublic: boolean;
  creatorId: string;
  communityId: string;
  invitedUserIds?: string[];
  imageUrl?: string;
}

export interface CreateGroupChatCommunityOutput {
  groupChat: {
    id: string;
    name: string;
    description?: string;
    isPublic: boolean;
    imageUrl?: string;
    createdAt: Date;
    updatedAt?: Date;
  };
  message: string;
}

@Injectable()
export class CreateGroupChatCommunityUseCase
  implements
    UseCase<CreateGroupChatCommunityInput, CreateGroupChatCommunityOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    //@Inject(CHAT_IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly chatImageUploadService: HybridUploadAdapterService
  ) {}

  async execute(
    input: CreateGroupChatCommunityInput
  ): Promise<CreateGroupChatCommunityOutput> {
    const {
      name,
      description,
      isPublic,
      creatorId,
      communityId,
      invitedUserIds = [],
      imageUrl,
    } = input;

    if (imageUrl) {
      // Create group chat entity
      const groupChat = GroupChat.create({
        name,
        description,
        isPublic,
        imageUrl,
      });

      // Create group chat with community association
      const createdGroupChat =
        await this.groupChatRepository.createGroupChatCommunity(
          groupChat,
          creatorId,
          communityId,
          invitedUserIds
        );

      return {
        groupChat: {
          id: createdGroupChat.id,
          name: createdGroupChat.name,
          description: createdGroupChat.description,
          isPublic: createdGroupChat.isPublic,
          imageUrl: createdGroupChat.imageUrl,
          createdAt: createdGroupChat.createdAt,
          updatedAt: createdGroupChat.updatedAt,
        },
        message: "Community group chat created successfully",
      };
    }
  }
}
