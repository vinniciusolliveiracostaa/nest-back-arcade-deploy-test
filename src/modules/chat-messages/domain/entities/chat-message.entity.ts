import { BaseEntity } from "../../../../shared/domain/entities/base.entity";

export class ChatMessage extends BaseEntity {
  constructor(
    public readonly senderId: string,
    public readonly receiverId: string,
    public readonly content: string,
    public readonly imageUrl?: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    senderId: string;
    receiverId: string;
    content: string;
    imageUrl?: string;
  }): ChatMessage {
    return new ChatMessage(
      data.senderId,
      data.receiverId,
      data.content,
      data.imageUrl
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof ChatMessage && entity.id === this.id;
  }
}
