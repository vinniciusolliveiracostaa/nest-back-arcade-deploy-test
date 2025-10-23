import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { RequestStatus } from "../enums/request-status.enum";
import { CommunityJoinRequestError } from "../errors/community.errors";

export class CommunityJoinRequest extends BaseEntity {
  constructor(
    public readonly communityId: string,
    public readonly userId: string,
    public readonly message?: string,
    public readonly status: RequestStatus = RequestStatus.PENDING,
    public readonly reviewedBy?: string,
    public readonly reviewedAt?: Date,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    communityId: string;
    userId: string;
    message?: string;
  }): CommunityJoinRequest {
    return new CommunityJoinRequest(
      data.communityId,
      data.userId,
      data.message,
      RequestStatus.PENDING
    );
  }

  static restore(
    id: string,
    communityId: string,
    userId: string,
    status: RequestStatus,
    createdAt: Date,
    updatedAt?: Date,
    message?: string,
    reviewedBy?: string,
    reviewedAt?: Date
  ): CommunityJoinRequest {
    return new CommunityJoinRequest(
      communityId,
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
    if (this.status !== RequestStatus.PENDING) {
      throw new CommunityJoinRequestError(
        `apenas solicitações pendentes podem ser aprovadas. Status atual: ${this.status}`
      );
    }
    (this as any).status = RequestStatus.APPROVED;
    (this as any).reviewedBy = reviewerId;
    (this as any).reviewedAt = new Date();
    this.updateTimestamp();
  }

  reject(reviewerId: string): void {
    if (this.status !== RequestStatus.PENDING) {
      throw new CommunityJoinRequestError(
        `apenas solicitações pendentes podem ser rejeitadas. Status atual: ${this.status}`
      );
    }
    (this as any).status = RequestStatus.REJECTED;
    (this as any).reviewedBy = reviewerId;
    (this as any).reviewedAt = new Date();
    this.updateTimestamp();
  }

  isPending(): boolean {
    return this.status === RequestStatus.PENDING;
  }

  isApproved(): boolean {
    return this.status === RequestStatus.APPROVED;
  }

  isRejected(): boolean {
    return this.status === RequestStatus.REJECTED;
  }

  hasBeenReviewed(): boolean {
    return this.status !== RequestStatus.PENDING;
  }

  getStatusDisplayName(): string {
    const statusNames = {
      [RequestStatus.PENDING]: "Pendente",
      [RequestStatus.APPROVED]: "Aprovada",
      [RequestStatus.REJECTED]: "Rejeitada",
    };
    return statusNames[this.status];
  }

  canBeApproved(): boolean {
    return this.status === RequestStatus.PENDING;
  }

  canBeRejected(): boolean {
    return this.status === RequestStatus.PENDING;
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof CommunityJoinRequest && entity.id === this.id;
  }
}
