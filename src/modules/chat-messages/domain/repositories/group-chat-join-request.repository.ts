import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import {
  GroupChatJoinRequest,
  JoinRequestStatus,
} from "../entities/group-chat-join-request.entity";

export interface GroupChatJoinRequestRepository
  extends BaseRepository<GroupChatJoinRequest> {
  findPendingRequest(
    groupChatId: string,
    userId: string
  ): Promise<GroupChatJoinRequest | null>;
  findPendingRequestsByGroupChatId(
    groupChatId: string
  ): Promise<GroupChatJoinRequest[]>;
  findByRequestId(requestId: string): Promise<GroupChatJoinRequest | null>;
  findByUserIdAndGroupChatId(
    userId: string,
    groupChatId: string
  ): Promise<GroupChatJoinRequest | null>;
  countPendingByGroupChatId(groupChatId: string): Promise<number>;
  updateStatus(
    requestId: string,
    status: JoinRequestStatus,
    reviewerId: string
  ): Promise<GroupChatJoinRequest>;
}
