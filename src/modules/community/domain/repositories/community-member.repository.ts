import { CommunityMember } from "../entities/community-member.entity";
import { CommunityRole } from "../enums/community-role.enum";

export interface CommunityMemberRepository {
  save(member: CommunityMember): Promise<CommunityMember>;
  findById(id: string): Promise<CommunityMember | null>;
  findByUserAndCommunity(
    userId: string,
    communityId: string
  ): Promise<CommunityMember | null>;
  findByCommunityId(communityId: string): Promise<CommunityMember[]>;
  findByUserId(userId: string): Promise<CommunityMember[]>;
  update(member: CommunityMember): Promise<CommunityMember>;
  delete(id: string): Promise<void>;
  deleteByUserAndCommunity(userId: string, communityId: string): Promise<void>;
  deleteAllByCommunityId(communityId: string): Promise<void>;
  existsByUserAndCommunity(
    userId: string,
    communityId: string
  ): Promise<boolean>;
  countByCommunityId(communityId: string): Promise<number>;
  findByRole(
    communityId: string,
    role: CommunityRole
  ): Promise<CommunityMember[]>;
}
