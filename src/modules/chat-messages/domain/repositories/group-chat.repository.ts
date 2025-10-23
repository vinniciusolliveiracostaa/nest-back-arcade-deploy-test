import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import { GroupChat } from "../entities/group-chat.entity";

export interface GroupChatRepository extends BaseRepository<GroupChat> {
  createGroupChat(
    groupChat: GroupChat,
    creatorId: string,
    invitedUserIds: string[]
  ): Promise<GroupChat>;
  createGroupChatCommunity(
    groupChat: GroupChat,
    creatorId: string,
    communityId: string,
    invitedUserIds?: string[]
  ): Promise<GroupChat>;
  updateGroupChat(
    groupChatId: string,
    data: Partial<GroupChat>
  ): Promise<GroupChat>;
  getGroupChatsForCommunity(communityId: string): Promise<GroupChat[]>;
  getGroupChat(groupChatId: string): Promise<GroupChat | null>;
  removeGroupChat(groupChatId: string): Promise<void>;
}
