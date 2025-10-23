import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GROUP_CHAT_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetGroupChatInput {
  groupChatId: string;
}

export interface GetGroupChatOutput {
  groupChat: {
    id: string;
    name: string;
    description?: string;
    isPublic: boolean;
    imageUrl?: string;
    createdAt: Date;
    updatedAt?: Date;
  };
}

@Injectable()
export class GetGroupChatUseCase
  implements UseCase<GetGroupChatInput, GetGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository
  ) {}

  async execute(input: GetGroupChatInput): Promise<GetGroupChatOutput> {
    const { groupChatId } = input;

    const groupChat = await this.groupChatRepository.getGroupChat(groupChatId);

    if (!groupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
    }

    return {
      groupChat: {
        id: groupChat.id,
        name: groupChat.name,
        description: groupChat.description,
        isPublic: groupChat.isPublic,
        imageUrl: groupChat.imageUrl,
        createdAt: groupChat.createdAt,
        updatedAt: groupChat.updatedAt,
      },
    };
  }
}
