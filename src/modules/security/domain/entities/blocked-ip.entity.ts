import { BaseEntity } from "../../../../shared/domain/entities/base.entity";

export class BlockedIP extends BaseEntity {
  constructor(
    public readonly ip: string,
    public readonly reason: string,
    public readonly blockedAt: Date,
    public readonly expiresAt?: Date,
    public readonly isActive: boolean = true,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    ip: string;
    reason: string;
    durationSeconds?: number;
  }): BlockedIP {
    const blockedAt = new Date();
    const expiresAt = data.durationSeconds
      ? new Date(Date.now() + data.durationSeconds * 1000)
      : undefined;

    return new BlockedIP(
      data.ip,
      data.reason,
      blockedAt,
      expiresAt
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof BlockedIP && entity.id === this.id;
  }

  isExpired(): boolean {
    if (!this.expiresAt) return false;
    return new Date() > this.expiresAt;
  }

  isPermanent(): boolean {
    return !this.expiresAt;
  }

  isCurrentlyBlocked(): boolean {
    return this.isActive && !this.isExpired();
  }
}