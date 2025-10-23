import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import { UserProfile } from "../entities/user-profile.entity";

export interface UserSearchFilters {
  name?: string;
  limit?: number;
}

export interface UserProfileRepository extends BaseRepository<UserProfile> {
  findByEmail(email: string): Promise<UserProfile | null>;
  searchUsers(filters: UserSearchFilters): Promise<UserProfile[]>;
  findManyByIds(ids: string[]): Promise<UserProfile[]>;
}
