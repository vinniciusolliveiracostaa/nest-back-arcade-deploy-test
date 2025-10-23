import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { SecuritySeverity } from "./security-rule.entity";

export class ThreatDetection extends BaseEntity {
  constructor(
    public readonly ip: string,
    public readonly userAgent: string,
    public readonly timestamp: Date,
    public readonly threatType: string,
    public readonly severity: SecuritySeverity,
    public readonly blocked: boolean,
    public readonly requestUrl?: string,
    public readonly requestBody?: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    ip: string;
    userAgent: string;
    threatType: string;
    severity: SecuritySeverity;
    blocked: boolean;
    requestUrl?: string;
    requestBody?: string;
  }): ThreatDetection {
    return new ThreatDetection(
      data.ip,
      data.userAgent,
      new Date(),
      data.threatType,
      data.severity,
      data.blocked,
      data.requestUrl,
      data.requestBody
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof ThreatDetection && entity.id === this.id;
  }

  isCritical(): boolean {
    return this.severity === SecuritySeverity.CRITICAL;
  }

  wasBlocked(): boolean {
    return this.blocked;
  }

  requiresIpBlocking(): boolean {
    return this.isCritical() && this.blocked;
  }
}
