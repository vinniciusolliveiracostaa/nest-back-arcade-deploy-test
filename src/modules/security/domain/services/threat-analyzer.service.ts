import { ThreatDetection } from "../entities/threat-detection.entity";

export interface ThreatAnalyzerService {
  analyzeThreat(
    ip: string,
    userAgent: string,
    url: string,
    body?: any,
    headers?: any
  ): Promise<ThreatDetection | null>;

  addCustomRule(rule: {
    name: string;
    pattern: string | RegExp;
    action: "block" | "log" | "rate_limit";
    severity: "low" | "medium" | "high" | "critical";
    enabled?: boolean;
  }): Promise<any>;

  removeRule(ruleId: string): Promise<boolean>;
  toggleRule(ruleId: string): Promise<boolean>;
  getRules(): any[];
  getSecurityStats(): Promise<any>;
}
