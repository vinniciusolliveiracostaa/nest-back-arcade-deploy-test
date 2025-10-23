import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { CommunityRole } from "../enums/community-role.enum";
import crypto from "crypto"

export class CommunityMember extends BaseEntity {
  private constructor(
    id: string,
    private readonly _userId: string,
    private readonly _communityId: string,
    private _role: CommunityRole,
    private readonly _joinedAt: Date,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(
    userId: string,
    communityId: string,
    role: CommunityRole = CommunityRole.MEMBER,
    id?: string
  ): CommunityMember {
    return new CommunityMember(
      id || crypto.randomUUID(),
      userId,
      communityId,
      role,
      new Date()
    );
  }

  static restore(
    id: string,
    userId: string,
    communityId: string,
    role: CommunityRole,
    joinedAt: Date,
    createdAt?: Date,
    updatedAt?: Date
  ): CommunityMember {
    return new CommunityMember(
      id,
      userId,
      communityId,
      role,
      joinedAt,
      createdAt,
      updatedAt
    );
  }

  // Getters
  get userId(): string {
    return this._userId;
  }

  get communityId(): string {
    return this._communityId;
  }

  get role(): CommunityRole {
    return this._role;
  }

  get joinedAt(): Date {
    return this._joinedAt;
  }

  // Methods
  updateRole(newRole: CommunityRole): void {
    this._role = newRole;
    this.updateTimestamp();
  }

  isAdmin(): boolean {
    return this._role === CommunityRole.ADMIN;
  }

  isCoAdmin(): boolean {
    return this._role === CommunityRole.CO_ADMIN;
  }

  isModerator(): boolean {
    return this._role === CommunityRole.MODERATOR;
  }

  isMember(): boolean {
    return this._role === CommunityRole.MEMBER;
  }

  canManageMembers(): boolean {
    return this.isAdmin() || this.isCoAdmin();
  }

  canModerateContent(): boolean {
    return this.isAdmin() || this.isCoAdmin() || this.isModerator();
  }

  canUpdateCommunity(): boolean {
    return this.isAdmin() || this.isCoAdmin() || this.isModerator();
  }

  canDeleteCommunity(): boolean {
    return this.isAdmin();
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof CommunityMember)) {
      return false;
    }
    return this.id === entity.id;
  }
}
