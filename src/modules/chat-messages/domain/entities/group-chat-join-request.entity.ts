import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { JoinRequestStatusError } from "../errors/chat.errors";

export enum JoinRequestStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export class GroupChatJoinRequest extends BaseEntity {
  constructor(
    public readonly groupChatId: string,
    public readonly userId: string,
    public readonly message?: string,
    public readonly status: JoinRequestStatus = JoinRequestStatus.PENDING,
    public readonly reviewedBy?: string,
    public readonly reviewedAt?: Date,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    groupChatId: string;
    userId: string;
    message?: string;
  }): GroupChatJoinRequest {
    return new GroupChatJoinRequest(
      data.groupChatId,
      data.userId,
      data.message,
      JoinRequestStatus.PENDING
    );
  }

  static restore(
    id: string,
    groupChatId: string,
    userId: string,
    status: JoinRequestStatus,
    createdAt: Date,
    updatedAt?: Date,
    message?: string,
    reviewedBy?: string,
    reviewedAt?: Date
  ): GroupChatJoinRequest {
    return new GroupChatJoinRequest(
      groupChatId,
      userId,
      message,
      status,
      reviewedBy,
      reviewedAt,
      id,
      createdAt,
      updatedAt
    );
  }

  approve(reviewerId: string): void {
    if (this.status !== JoinRequestStatus.PENDING) {
      throw new JoinRequestStatusError("PENDING", this.status);
    }
    (this as any).status = JoinRequestStatus.APPROVED;
    (this as any).reviewedBy = reviewerId;
    (this as any).reviewedAt = new Date();
    this.updateTimestamp();
  }

  reject(reviewerId: string): void {
    if (this.status !== JoinRequestStatus.PENDING) {
      throw new JoinRequestStatusError("PENDING", this.status);
    }
    (this as any).status = JoinRequestStatus.REJECTED;
    (this as any).reviewedBy = reviewerId;
    (this as any).reviewedAt = new Date();
    this.updateTimestamp();
  }

  isPending(): boolean {
    return this.status === JoinRequestStatus.PENDING;
  }

  isApproved(): boolean {
    return this.status === JoinRequestStatus.APPROVED;
  }

  isRejected(): boolean {
    return this.status === JoinRequestStatus.REJECTED;
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof GroupChatJoinRequest && entity.id === this.id;
  }
}
