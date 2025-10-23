export interface SearchWeights {
  content: number;
  author: number;
  engagement: number;
  recency: number;
  exactMatch: number;
}

export type MatchType = 'exact' | 'partial' | 'fuzzy';

export interface RankedResult<T> {
  item: T;
  score: number;
  matchType: MatchType;
}

export interface SearchResultUser {
  id: string;
  name: string;
  email: string;
  username?: string;
  profileImage?: string;
  _count?: {
    posts: number;
    following: number;
    followers?: number; // Adicionado
  };
}

export interface SearchResultPost {
  id: string;
  title: string;
  body: string;
  createdAt: Date;
  image?: string;
  user: {
    id: string;
    name: string;
    profileImage?: string;
    username?: string;
    _count?: {
      followers: number; 
    };
    followers?: Array<{ followedUserId: string }>; 
  };
  likes: Array<{ id: string; userId: string }>;
  comments: Array<{
    id: string;
    user: {
      id: string;
      name: string;
      profileImage?: string;
      username?: string;
      _count?: {
        followers: number;
      };
      followers?: Array<{ followedUserId: string }>;
    };
  }>;
  isLiked?: boolean;
}


export interface SearchResultCommunity {
  id: string;
  name: string;
  imageUrl?: string;
  description?: string;
  _count?: {
    members: number;
    posts: number;
  };
}

export interface SearchResultGroup {
  id: string;
  name: string;
  imageUrl?: string;
  description?: string;
  _count?: {
    members: number;
    messages: number;
  };
}

export interface EngagementStats {
  maxLikes: number;
  maxComments: number;
  maxFollowers: number;
  newestPostDate: Date;
}

export class SearchResult {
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
  
  constructor(data: Partial<SearchResult>) {
    Object.assign(this, data);
  }
}