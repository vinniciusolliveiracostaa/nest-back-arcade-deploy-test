import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GROUP_CHAT_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetGroupChatsForCommunityInput {
  communityId: string;
}

export interface GroupChatData {
  id: string;
  name: string;
  description?: string;
  isPublic: boolean;
  imageUrl?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface GetGroupChatsForCommunityOutput {
  groupChats: GroupChatData[];
  count: number;
}

@Injectable()
export class GetGroupChatsForCommunityUseCase
  implements
    UseCase<GetGroupChatsForCommunityInput, GetGroupChatsForCommunityOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository
  ) {}

  async execute(
    input: GetGroupChatsForCommunityInput
  ): Promise<GetGroupChatsForCommunityOutput> {
    const { communityId } = input;

    const groupChats =
      await this.groupChatRepository.getGroupChatsForCommunity(communityId);

    return {
      groupChats: groupChats.map((groupChat) => ({
        id: groupChat.id,
        name: groupChat.name,
        description: groupChat.description,
        isPublic: groupChat.isPublic,
        imageUrl: groupChat.imageUrl,
        createdAt: groupChat.createdAt,
        updatedAt: groupChat.updatedAt,
      })),
      count: groupChats.length,
    };
  }
}
