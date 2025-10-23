import { Injectable, Inject } from '@nestjs/common';
import { ISearchRepository } from '../../domain/repositories/search.repository.interface';
import { IRankingService } from '../../domain/services/ranking.service.interface';
import { RankedResult, SearchResultGroup } from '../../domain/entities/search-result.entity';

@Injectable()
export class SearchGroupsUseCase {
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
  ): Promise<RankedResult<SearchResultGroup>[]> {
    if (!query.trim()) return [];

    const sanitizedQuery = query.replace(/[^a-zA-Z0-9@.\sçáàâãéêíóôõúüñ]/gi, '');
    const lowerQuery = sanitizedQuery.toLowerCase();

    // Chamando os métodos corretos para grupos
    const groups = await this.searchRepository.findGroups(sanitizedQuery);
    const ranked = this.rankingService.rankGroups(groups, lowerQuery);

    // Paginação
    const start = (page - 1) * limit;
    return ranked.slice(start, start + limit);
  }
}
