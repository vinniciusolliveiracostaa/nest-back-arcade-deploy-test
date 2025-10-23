import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import {
  GROUP_CHAT_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";

export interface UpdateGroupChatInput {
  groupChatId: string;
  userId: string; // User performing the update (must be admin)
  name?: string;
  description?: string;
  isPublic?: boolean;
  imageUrl?: string;
}

export interface UpdateGroupChatOutput {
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
export class UpdateGroupChatUseCase
  implements UseCase<UpdateGroupChatInput, UpdateGroupChatOutput>
{
  constructor(
    @Inject(GROUP_CHAT_REPOSITORY_TOKEN)
    private readonly groupChatRepository: GroupChatRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(input: UpdateGroupChatInput): Promise<UpdateGroupChatOutput> {
    const { groupChatId, userId, name, description, isPublic, imageUrl } =
      input;

    // Check if group chat exists
    const existingGroupChat =
      await this.groupChatRepository.getGroupChat(groupChatId);
    if (!existingGroupChat) {
      throw new NotFoundException(
        `Group chat with ID ${groupChatId} not found`
      );
    }

    // Check if user has permission (must be admin or moderator)
    const userRole = await this.groupChatMemberRepository.getMemberRole(
      groupChatId,
      userId
    );
    if (
      !userRole ||
      (userRole !== CommunityRole.ADMIN && userRole !== CommunityRole.MODERATOR)
    ) {
      throw new ForbiddenException(
        "Only admins or moderators can update group chat"
      );
    }

    // Prepare update data (only include fields that are provided)
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (isPublic !== undefined) updateData.isPublic = isPublic;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;

    // If no data to update, return current state
    if (Object.keys(updateData).length === 0) {
      return {
        groupChat: {
          id: existingGroupChat.id,
          name: existingGroupChat.name,
          description: existingGroupChat.description,
          isPublic: existingGroupChat.isPublic,
          imageUrl: existingGroupChat.imageUrl,
          createdAt: existingGroupChat.createdAt,
          updatedAt: existingGroupChat.updatedAt,
        },
        message: "No changes were made to the group chat",
      };
    }

    // Update the group chat
    const updatedGroupChat = await this.groupChatRepository.updateGroupChat(
      groupChatId,
      updateData
    );

    return {
      groupChat: {
        id: updatedGroupChat.id,
        name: updatedGroupChat.name,
        description: updatedGroupChat.description,
        isPublic: updatedGroupChat.isPublic,
        imageUrl: updatedGroupChat.imageUrl,
        createdAt: updatedGroupChat.createdAt,
        updatedAt: updatedGroupChat.updatedAt,
      },
      message: "Group chat updated successfully",
    };
  }
}
