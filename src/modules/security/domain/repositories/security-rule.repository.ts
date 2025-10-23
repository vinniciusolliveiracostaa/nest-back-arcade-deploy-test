import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import { SecurityRule } from "../entities/security-rule.entity";

export interface SecurityRuleRepository extends BaseRepository<SecurityRule> {
  findAllActive(): Promise<SecurityRule[]>;
  findByName(name: string): Promise<SecurityRule | null>;
  toggleRule(id: string): Promise<boolean>;
  countActiveRules(): Promise<number>;
}
