import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { InvalidItemDataError } from "../errors/store.errors";

export class UserItem extends BaseEntity {
  constructor(
    public readonly userId: string,
    public readonly itemId: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);

    if (!userId || userId.trim() === "") {
      throw new InvalidItemDataError("userId", userId);
    }

    if (!itemId || itemId.trim() === "") {
      throw new InvalidItemDataError("itemId", itemId);
    }
  }

  static create(data: { userId: string; itemId: string }): UserItem {
    return new UserItem(data.userId, data.itemId);
  }

  static restore(
    id: string,
    userId: string,
    itemId: string,
    createdAt: Date,
    updatedAt?: Date
  ): UserItem {
    return new UserItem(userId, itemId, id, createdAt, updatedAt);
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof UserItem && entity.id === this.id;
  }

  belongsToUser(userId: string): boolean {
    return this.userId === userId;
  }

  isItemType(itemId: string): boolean {
    return this.itemId === itemId;
  }
}
