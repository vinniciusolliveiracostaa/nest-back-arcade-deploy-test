import {
  SearchResultUser,
  SearchResultPost,
  SearchResultCommunity,
  SearchResultGroup,
  EngagementStats,
} from '../entities/search-result.entity';

export interface ISearchRepository {
  findUsers(query: string, limit?: number): Promise<SearchResultUser[]>;
  findPosts(query: string, limit?: number): Promise<SearchResultPost[]>;
  findCommunities(query: string, limit?: number): Promise<SearchResultCommunity[]>;
  findGroups(query: string, limit?: number): Promise<SearchResultGroup[]>;
  getEngagementStats(): Promise<EngagementStats>;
}