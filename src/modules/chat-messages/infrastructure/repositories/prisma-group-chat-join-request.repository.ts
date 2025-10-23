import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { GroupChatJoinRequestRepository } from "../../domain/repositories/group-chat-join-request.repository";
import {
  GroupChatJoinRequest,
  JoinRequestStatus,
} from "../../domain/entities/group-chat-join-request.entity";

@Injectable()
export class PrismaGroupChatJoinRequestRepository
  implements GroupChatJoinRequestRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<GroupChatJoinRequest | null> {
    return null;
  }
  async save(entity: GroupChatJoinRequest): Promise<GroupChatJoinRequest> {
    return entity;
  }
  async update(entity: GroupChatJoinRequest): Promise<GroupChatJoinRequest> {
    return entity;
  }
  async delete(id: string): Promise<void> {}

  async findPendingRequest(
    groupChatId: string,
    userId: string
  ): Promise<GroupChatJoinRequest | null> {
    return null;
  }

  async findPendingRequestsByGroupChatId(
    groupChatId: string
  ): Promise<GroupChatJoinRequest[]> {
    return [];
  }

  async findByRequestId(
    requestId: string
  ): Promise<GroupChatJoinRequest | null> {
    return null;
  }

  async findByUserIdAndGroupChatId(
    userId: string,
    groupChatId: string
  ): Promise<GroupChatJoinRequest | null> {
    return null;
  }

  async countPendingByGroupChatId(groupChatId: string): Promise<number> {
    return 0;
  }

  async updateStatus(
    requestId: string,
    status: JoinRequestStatus,
    reviewerId: string
  ): Promise<GroupChatJoinRequest> {
    const request = new GroupChatJoinRequest(
      "groupChatId",
      "userId",
      "message"
    );
    return request;
  }
}
