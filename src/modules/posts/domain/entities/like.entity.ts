import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import crypto from "crypto"

export class Like extends BaseEntity {
  private constructor(
    id: string,
    private readonly _userId: string,
    private readonly _postId: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(userId: string, postId: string, id?: string): Like {
    return new Like(id || crypto.randomUUID(), userId, postId);
  }

  static restore(
    id: string,
    userId: string,
    postId: string,
    createdAt?: Date,
    updatedAt?: Date
  ): Like {
    return new Like(id, userId, postId, createdAt, updatedAt);
  }

  // Getters
  get userId(): string {
    return this._userId;
  }

  get postId(): string {
    return this._postId;
  }

  // Methods
  isOwnedBy(userId: string): boolean {
    return this._userId === userId;
  }

  canBeRemovedBy(userId: string): boolean {
    return this.isOwnedBy(userId);
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Like)) {
      return false;
    }
    return this.id === entity.id;
  }
}
