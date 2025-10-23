import { BaseEntity } from "../../../../shared/domain/entities/base.entity";

export class GroupChat extends BaseEntity {
  constructor(
    public readonly name: string,
    public readonly description?: string,
    public readonly imageUrl?: string,
    public readonly isPublic: boolean = true,
    public readonly communityId?: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    name: string;
    description?: string;
    imageUrl?: string;
    isPublic?: boolean;
    communityId?: string;
  }): GroupChat {
    return new GroupChat(
      data.name,
      data.description,
      data.imageUrl,
      data.isPublic ?? true,
      data.communityId
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof GroupChat && entity.id === this.id;
  }
}
