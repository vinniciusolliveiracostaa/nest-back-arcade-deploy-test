import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ThreatAnalyzerService } from "../../domain/services/threat-analyzer.service";
import { THREAT_ANALYZER_SERVICE_TOKEN } from "../../domain/repositories/tokens";

export interface GetSecurityStatsInput {}

export interface GetSecurityStatsOutput {
  stats: any;
}

@Injectable()
export class GetSecurityStatsUseCase
  implements UseCase<GetSecurityStatsInput, GetSecurityStatsOutput>
{
  constructor(
    @Inject(THREAT_ANALYZER_SERVICE_TOKEN)
    private readonly threatAnalyzer: ThreatAnalyzerService
  ) {}

  async execute(input: GetSecurityStatsInput): Promise<GetSecurityStatsOutput> {
    const stats = await this.threatAnalyzer.getSecurityStats();
    return { stats };
  }
}
