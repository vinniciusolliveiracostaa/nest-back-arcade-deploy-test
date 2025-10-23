import { Follow } from "../entities/follow.entity";

export interface FollowRepository {
  save(follow: Follow): Promise<Follow>;
  findByFollowingAndFollowed(
    followingUserId: string,
    followedUserId: string
  ): Promise<Follow | null>;
  findFollowersByUserId(
    userId: string,
    offset?: number,
    limit?: number
  ): Promise<Follow[]>;
  findFollowingByUserId(
    userId: string,
    offset?: number,
    limit?: number
  ): Promise<Follow[]>;
  delete(followingUserId: string, followedUserId: string): Promise<void>;
  existsByFollowingAndFollowed(
    followingUserId: string,
    followedUserId: string
  ): Promise<boolean>;
  countFollowersByUserId(userId: string): Promise<number>;
  countFollowingByUserId(userId: string): Promise<number>;
  getMutualFollowers(userId: string): Promise<Follow[]>;
}
