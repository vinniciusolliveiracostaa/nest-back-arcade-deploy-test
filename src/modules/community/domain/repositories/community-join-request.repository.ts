import { CommunityJoinRequest } from "../entities/community-join-request.entity";
import { RequestStatus } from "../enums/request-status.enum";

export interface CommunityJoinRequestRepository {
  save(request: CommunityJoinRequest): Promise<CommunityJoinRequest>;
  findById(id: string): Promise<CommunityJoinRequest | null>;
  findByUserAndCommunity(
    userId: string,
    communityId: string
  ): Promise<CommunityJoinRequest | null>;
  findByCommunityId(communityId: string): Promise<CommunityJoinRequest[]>;
  findByUserId(userId: string): Promise<CommunityJoinRequest[]>;
  findPendingByCommunityId(
    communityId: string
  ): Promise<CommunityJoinRequest[]>;
  update(request: CommunityJoinRequest): Promise<CommunityJoinRequest>;
  delete(id: string): Promise<void>;
  deleteByUserAndCommunity(userId: string, communityId: string): Promise<void>;
  existsByUserAndCommunity(
    userId: string,
    communityId: string
  ): Promise<boolean>;
  existsPendingByUserAndCommunity(
    userId: string,
    communityId: string
  ): Promise<boolean>;
  findByStatus(status: RequestStatus): Promise<CommunityJoinRequest[]>;
  countPendingByCommunityId(communityId: string): Promise<number>;
}
