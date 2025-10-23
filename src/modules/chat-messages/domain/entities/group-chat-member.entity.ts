import { BaseEntity } from "../../../../shared/domain/entities/base.entity";

export enum CommunityRole {
  ADMIN = "ADMIN",
  CO_ADMIN = "CO_ADMIN",
  MEMBER = "MEMBER",
  MODERATOR = "MODERATOR",
}

export class GroupChatMember extends BaseEntity {
  constructor(
    public readonly userId: string,
    public readonly groupChatId: string,
    public readonly role: CommunityRole,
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
    role: CommunityRole;
    user?: { name: string; imageUrl?: string };
  }): GroupChatMember {
    return new GroupChatMember(
      data.userId,
      data.groupChatId,
      data.role,
      data.user
    );
  }

  isAdmin(): boolean {
    return this.role === CommunityRole.ADMIN;
  }

  isModerator(): boolean {
    return this.role === CommunityRole.MODERATOR;
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof GroupChatMember && entity.id === this.id;
  }
}
