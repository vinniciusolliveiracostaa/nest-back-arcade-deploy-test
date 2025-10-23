import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { SelfFollowError } from "../errors/follow.errors";

export class Follow extends BaseEntity {
  constructor(
    public readonly followerId: string,
    public readonly followedId: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this.validateFollowRelationship();
  }

  private validateFollowRelationship(): void {
    if (this.followerId === this.followedId) {
      throw new SelfFollowError(this.followerId);
    }
  }

  static create(data: { followerId: string; followedId: string }): Follow {
    return new Follow(data.followerId, data.followedId);
  }

  static restore(
    id: string,
    followerId: string,
    followedId: string,
    createdAt: Date,
    updatedAt?: Date
  ): Follow {
    return new Follow(followerId, followedId, id, createdAt, updatedAt);
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof Follow && entity.id === this.id;
  }

  involvesPair(followerId: string, followedId: string): boolean {
    return this.followerId === followerId && this.followedId === followedId;
  }

  involvesUser(userId: string): boolean {
    return this.followerId === userId || this.followedId === userId;
  }

  isFollower(userId: string): boolean {
    return this.followerId === userId;
  }

  isFollowed(userId: string): boolean {
    return this.followedId === userId;
  }

  getRelationshipType(userId: string): "follower" | "followed" | "none" {
    if (this.followerId === userId) return "follower";
    if (this.followedId === userId) return "followed";
    return "none";
  }

  getOtherUserId(userId: string): string | null {
    if (this.followerId === userId) return this.followedId;
    if (this.followedId === userId) return this.followerId;
    return null;
  }

  toRelationshipData() {
    return {
      id: this.id,
      followerId: this.followerId,
      followedId: this.followedId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
