import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChat } from "../../domain/entities/group-chat.entity";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import {
  GROUP_CHAT_REPOSITORY_TOKEN,
  CHAT_IMAGE_UPLOAD_SERVICE_TOKEN,
} from "../../domain/repositories/tokens";
import { HybridUploadAdapterService } from "src/modules/cloudinarys/infrastructure/services/hybrid-upload-adapter.service";

export interface CreateGroupChatInput {
  name: string;
  description?: string;
  isPublic?: boolean;
  creatorId: string;
  invitedUserIds: string[];
  imageUrl?: string;
}

export interface CreateGroupChatOutput {
  groupChat: GroupChat;
}

@Injectable()
export class CreateGroupChatUseCase
  implements UseCase<CreateGroupChatInput, CreateGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    //@Inject(CHAT_IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly imageUploadService: HybridUploadAdapterService
  ) {}

  async execute(input: CreateGroupChatInput): Promise<CreateGroupChatOutput> {
    console.log("Group", input);

    const groupChat = GroupChat.create({
      name: input.name,
      description: input.description,
      isPublic: input.isPublic,
      imageUrl: input.imageUrl,
    });

    const createdGroupChat = await this.groupChatRepository.createGroupChat(
      groupChat,
      input.creatorId,
      input.invitedUserIds
    );

    return { groupChat: createdGroupChat };
  }
}
