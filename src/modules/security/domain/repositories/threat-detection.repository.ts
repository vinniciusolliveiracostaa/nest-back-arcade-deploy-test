import { BaseRepository } from "../../../../shared/application/repositories/base.repository";
import { ThreatDetection } from "../entities/threat-detection.entity";
import { SecuritySeverity } from "../entities/security-rule.entity";

export interface ThreatDetectionRepository extends BaseRepository<ThreatDetection> {
  findByIP(ip: string): Promise<ThreatDetection[]>;
  findRecent(limit: number): Promise<ThreatDetection[]>;
  findBySeverity(severity: SecuritySeverity): Promise<ThreatDetection[]>;
  findBlocked(): Promise<ThreatDetection[]>;
  countTotalThreats(): Promise<number>;
  countThreatsToday(): Promise<number>;
  getStats(): Promise<{
    totalThreats: number;
    blockedRequests: number;
    threatsToday: number;
  }>;
} 