import { BaseEntity } from "../../../../shared/domain/entities/base.entity";

export class GroupMessage extends BaseEntity {
  constructor(
    public readonly userId: string,
    public readonly groupChatId: string,
    public readonly content: string,
    public readonly imageUrl?: string,
    public readonly user?: { name: string; imageUrl?: string },
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    userId: string;
    groupChatId: string;
    content: string;
    imageUrl?: string;
    user?: { name: string; imageUrl?: string };
  }): GroupMessage {
    return new GroupMessage(
      data.userId,
      data.groupChatId,
      data.content,
      data.imageUrl,
      data.user
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof GroupMessage && entity.id === this.id;
  }
}
