import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import {
  GroupChatMember,
  CommunityRole,
} from "../entities/group-chat-member.entity";

export interface GroupChatMemberRepository
  extends BaseRepository<GroupChatMember> {
  getGroupChatMembers(groupChatId: string): Promise<GroupChatMember[]>;
  addGroupChatMember(member: GroupChatMember): Promise<GroupChatMember>;
  removeGroupChatMember(groupChatId: string, userId: string): Promise<void>;
  updateGroupChatMemberRole(
    groupChatId: string,
    userId: string,
    newRole: CommunityRole
  ): Promise<GroupChatMember>;
  joinGroupChat(groupChatId: string, userId: string): Promise<GroupChatMember>;
  leaveGroupChat(groupChatId: string, userId: string): Promise<void>;
  isMember(groupChatId: string, userId: string): Promise<boolean>;
  getMemberRole(
    groupChatId: string,
    userId: string
  ): Promise<CommunityRole | null>;
  findByUserAndGroupChat(
    userId: string,
    groupChatId: string
  ): Promise<GroupChatMember | null>;
}
