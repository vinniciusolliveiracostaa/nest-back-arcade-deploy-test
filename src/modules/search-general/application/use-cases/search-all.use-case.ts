import { Injectable, Inject } from '@nestjs/common';
import { ISearchRepository } from '../../domain/repositories/search.repository.interface';
import { IRankingService } from '../../domain/services/ranking.service.interface';
import { SearchResult } from '../../domain/entities/search-result.entity';

@Injectable()
export class SearchAllUseCase {
  constructor(
    @Inject('ISearchRepository')
    private readonly searchRepository: ISearchRepository,
    @Inject('IRankingService')
    private readonly rankingService: IRankingService,
  ) {}

  async execute(
    query: string,
    userId?: string,
    options?: { limit?: number; page?: number },
  ): Promise<SearchResult> {
    const page = options?.page || 1;
    const limit = options?.limit ?? 10; // default 10


    if (!query.trim()) {
      return new SearchResult({
        users: [],
        posts: [],
        communities: [],
        groups: [],
        totalResults: { users: 0, posts: 0, communities: 0, groups: 0 },
      });
    }

    const sanitizedQuery = query.replace(/[^a-zA-Z0-9@.\sçáàâãéêíóôõúüñ]/gi, '');
    const lowerQuery = sanitizedQuery.toLowerCase();

    const [usersRaw, postsRaw, communitiesRaw, groupsRaw, engagementStats] =
      await Promise.all([
        this.searchRepository.findUsers(sanitizedQuery),
        this.searchRepository.findPosts(sanitizedQuery),
        this.searchRepository.findCommunities(sanitizedQuery),
        this.searchRepository.findGroups(sanitizedQuery),
        this.searchRepository.getEngagementStats(),
      ]);

    const users = this.rankingService.rankUsers(usersRaw, lowerQuery);
    const posts = this.rankingService.rankPosts(postsRaw, lowerQuery, engagementStats);
    const communities = this.rankingService.rankCommunities(communitiesRaw, lowerQuery);
    const groups = this.rankingService.rankGroups(groupsRaw, lowerQuery);

     const paginate = (arr: any[]) => {
      const start = (page - 1) * limit;
      return arr.slice(start, start + limit);
    };

    return new SearchResult({
      users: paginate(users),
      posts: paginate(posts),
      communities: paginate(communities),
      groups: paginate(groups),
      totalResults: {
        users: users.length,
        posts: posts.length,
        communities: communities.length,
        groups: groups.length,
      },
    });
  }
}
