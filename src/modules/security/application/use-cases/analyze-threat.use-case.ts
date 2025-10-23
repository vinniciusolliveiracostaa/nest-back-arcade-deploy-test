import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ThreatDetection } from "../../domain/entities/threat-detection.entity";
import { ThreatAnalyzerService } from "../../domain/services/threat-analyzer.service";
import { THREAT_ANALYZER_SERVICE_TOKEN } from "../../domain/repositories/tokens";

export interface AnalyzeThreatInput {
  ip: string;
  userAgent: string;
  url: string;
  body?: any;
  headers?: any;
}

export interface AnalyzeThreatOutput {
  threat: ThreatDetection | null;
}

@Injectable()
export class AnalyzeThreatUseCase
  implements UseCase<AnalyzeThreatInput, AnalyzeThreatOutput>
{
  constructor(
    @Inject(THREAT_ANALYZER_SERVICE_TOKEN)
    private readonly threatAnalyzer: ThreatAnalyzerService
  ) {}

  async execute(input: AnalyzeThreatInput): Promise<AnalyzeThreatOutput> {
    const threat = await this.threatAnalyzer.analyzeThreat(
      input.ip,
      input.userAgent,
      input.url,
      input.body,
      input.headers
    );

    return { threat };
  }
}
