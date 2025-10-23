import { BaseEntity } from "../../../../shared/domain/entities/base.entity";

export enum SecurityAction {
  BLOCK = "block",
  LOG = "log",
  RATE_LIMIT = "rate_limit",
}

export enum SecuritySeverity {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical",
}

export class SecurityRule extends BaseEntity {
  constructor(
    public readonly name: string,
    public readonly pattern: string | RegExp,
    public readonly action: SecurityAction,
    public readonly severity: SecuritySeverity,
    public readonly enabled: boolean = true,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(data: {
    name: string;
    pattern: string | RegExp;
    action: SecurityAction;
    severity: SecuritySeverity;
    enabled?: boolean;
  }): SecurityRule {
    return new SecurityRule(
      data.name,
      data.pattern,
      data.action,
      data.severity,
      data.enabled ?? true
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof SecurityRule && entity.id === this.id;
  }

  isActive(): boolean {
    return this.enabled;
  }

  isCritical(): boolean {
    return this.severity === SecuritySeverity.CRITICAL;
  }

  shouldBlock(): boolean {
    return this.action === SecurityAction.BLOCK;
  }

  toggle(): SecurityRule {
    return new SecurityRule(
      this.name,
      this.pattern,
      this.action,
      this.severity,
      !this.enabled,
      this.id,
      this.createdAt,
      this.updatedAt
    );
  }
}
