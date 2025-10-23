import {
  RankedResult,
  SearchResultUser,
  SearchResultPost,
  SearchResultCommunity,
  SearchResultGroup,
  EngagementStats,
} from '../entities/search-result.entity';

export interface IRankingService {
  rankUsers(
    users: SearchResultUser[],
    query: string,
  ): RankedResult<SearchResultUser>[];

  rankPosts(
    posts: SearchResultPost[],
    query: string,
    stats: EngagementStats,
  ): RankedResult<SearchResultPost>[];

  rankCommunities(
    communities: SearchResultCommunity[],
    query: string,
  ): RankedResult<SearchResultCommunity>[];

  rankGroups(
    groups: SearchResultGroup[],
    query: string,
  ): RankedResult<SearchResultGroup>[];
}