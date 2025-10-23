import {
  RankedResult,
  SearchResultUser,
  SearchResultPost,
  SearchResultCommunity,
  SearchResultGroup,
} from '../../domain/entities/search-result.entity';

export class SearchResponseDto {
  users: RankedResult<SearchResultUser>[];
  posts: RankedResult<SearchResultPost>[];
  communities: RankedResult<SearchResultCommunity>[];
  groups: RankedResult<SearchResultGroup>[];
  totalResults: {
    users: number;
    posts: number;
    communities: number;
    groups: number;
  };
}

export class UserSearchResponseDto {
  data: RankedResult<SearchResultUser>[];
  total: number;
}

export class PostSearchResponseDto {
  data: RankedResult<SearchResultPost>[];
  total: number;
}

export class CommunitySearchResponseDto {
  data: RankedResult<SearchResultCommunity>[];
  total: number;
}

export class GroupSearchResponseDto {
  data: RankedResult<SearchResultGroup>[];
  total: number;
}