import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import { GroupMessage } from "../entities/group-message.entity";

export interface GroupMessageRepository extends BaseRepository<GroupMessage> {
  sendGroupMessage(groupMessage: GroupMessage): Promise<GroupMessage>;
  getGroupMessages(groupChatId: string): Promise<GroupMessage[]>;
  deleteGroupMessage(messageId: string): Promise<void>;
  findMessageWithDetails(messageId: string): Promise<{
    message: GroupMessage;
    senderId: string;
    groupChatId: string;
  } | null>;
}
