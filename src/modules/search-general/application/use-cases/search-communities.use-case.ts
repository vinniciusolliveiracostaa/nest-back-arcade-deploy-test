import { Injectable, Inject } from '@nestjs/common';
import { ISearchRepository } from '../../domain/repositories/search.repository.interface';
import { IRankingService } from '../../domain/services/ranking.service.interface';
import { RankedResult, SearchResultCommunity } from '../../domain/entities/search-result.entity';

@Injectable()
export class SearchCommunitiesUseCase {
  constructor(
    @Inject('ISearchRepository')
    private readonly searchRepository: ISearchRepository,
    @Inject('IRankingService')
    private readonly rankingService: IRankingService,
  ) {}

  async execute(
  query: string,
  limit = 10,
  page = 1,
): Promise<RankedResult<SearchResultCommunity>[]> {
  if (!query.trim()) return [];

  const sanitizedQuery = query.replace(/[^a-zA-Z0-9@.\sçáàâãéêíóôõúüñ]/gi, '');
  const lowerQuery = sanitizedQuery.toLowerCase();

  const communities = await this.searchRepository.findCommunities(sanitizedQuery);
  const ranked = this.rankingService.rankCommunities(communities, lowerQuery);

  // Paginação
  const start = (page - 1) * limit;
  return ranked.slice(start, start + limit);
}

}