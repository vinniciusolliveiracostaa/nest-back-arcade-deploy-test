import { Injectable, Inject } from '@nestjs/common';
import { IRankingService } from './ranking.service.interface';
import { ISimilarityService } from './similarity.service.interface';
import {
  RankedResult,
  SearchResultUser,
  SearchResultPost,
  SearchResultCommunity,
  SearchResultGroup,
  EngagementStats,
  SearchWeights,
  MatchType,
} from '../../domain/entities/search-result.entity';

@Injectable()
export class RankingService implements IRankingService {
  private readonly POST_WEIGHTS: SearchWeights = {
    content: 0.4,      
    author: 0.25,      
    engagement: 0.25,  
    recency: 0.1,      
    exactMatch: 0.1,   
  };

  private readonly USER_WEIGHTS: SearchWeights = {
    content: 0.6,
    author: 0.0,
    engagement: 0.2,
    recency: 0.2,
    exactMatch: 0.0,
  };

  private readonly COMMUNITY_WEIGHTS: SearchWeights = {
    content: 0.7,
    author: 0.0,
    engagement: 0.2,
    recency: 0.1,
    exactMatch: 0.0,
  };

  private readonly GROUP_WEIGHTS: SearchWeights = {
    content: 0.6,
    author: 0.0,
    engagement: 0.2,
    recency: 0.2,
    exactMatch: 0.0,
  };

  constructor(
    @Inject('ISimilarityService')
    private readonly similarityService: ISimilarityService,
  ) {}

  private calculateScore(
    content: number,
    author: number,
    engagement: number,
    recency: number,
    exactMatch: number,
    weights: SearchWeights,
  ): number {
    return (
      content * weights.content +
      author * weights.author +
      engagement * weights.engagement +
      recency * weights.recency +
      exactMatch * weights.exactMatch
    );
  }

  rankUsers(
    users: SearchResultUser[],
    query: string,
  ): RankedResult<SearchResultUser>[] {
    const matches = users.map((user) => {
      const content = this.similarityService.calculateStringSimilarity(
        query,
        `${user.name} ${user.username || ''} ${user.email}`,
      );
      const engagement = this.calculateUserEngagementScore(user);
      const recency = 0.5;
      const exactMatch = this.calculateExactMatch(query, `${user.name} ${user.username}`);

      const matchType = this.determineMatchType(content, exactMatch);

      return {
        item: user,
        score: this.calculateScore(
          content,
          0,
          engagement,
          recency,
          exactMatch,
          this.USER_WEIGHTS,
        ),
        matchType,
      };
    });

    return matches.sort((a, b) => b.score - a.score);
  }

  rankPosts(
    posts: SearchResultPost[],
    query: string,
    stats: EngagementStats,
    currentUserId?: string
  ): RankedResult<SearchResultPost>[] {
    const ranked: RankedResult<SearchResultPost>[] = posts.map(post => {
      // 1. CONTENT SCORE - Similaridade do texto com a query (0-1)
      const contentSimilarity = this.similarityService.calculateStringSimilarity(
        query,
        `${post.title} ${post.body}`
      );

      // 2. AUTHOR SCORE - Popularidade do autor (0-1)
      const followersCount = post.user._count?.followers || 0;
      const authorScore = stats.maxFollowers > 0 
        ? Math.min(followersCount / stats.maxFollowers, 1)
        : 0;

      // 3. ENGAGEMENT SCORE - Usa o método já implementado (0-1)
      const engagementScore = this.calculatePostEngagementScore(
        post,
        stats,
        currentUserId
      );

      // 4. RECENCY SCORE - Posts mais recentes têm score maior (0-1)
      const recencyScore = this.calculateRecencyScore(post.createdAt);

      // 5. EXACT MATCH - Bonus para matches exatos no título (0-1)
      const exactMatch = this.calculateExactMatch(query, post.title);

      // 6. CALCULA SCORE FINAL usando POST_WEIGHTS
      const finalScore = this.calculateScore(
        contentSimilarity,
        authorScore,
        engagementScore,
        recencyScore,
        exactMatch,
        this.POST_WEIGHTS
      );

      // 7. DETERMINA TIPO DE MATCH
      const matchType = this.determineMatchType(contentSimilarity, exactMatch);

      return {
        item: post,
        score: finalScore,
        matchType
      };
    });

    // Ordena por score decrescente
    return ranked.sort((a, b) => b.score - a.score);
  }

  rankCommunities(
    communities: SearchResultCommunity[],
    query: string,
  ): RankedResult<SearchResultCommunity>[] {
    const matches = communities.map((community) => {
      const content = this.similarityService.calculateStringSimilarity(
        query,
        `${community.name} ${community.description || ''}`,
      );
      const engagement = this.calculateCommunityEngagementScore(community);
      const recency = 0.5;
      const exactMatch = this.calculateExactMatch(query, community.name);

      const matchType = this.determineMatchType(content, exactMatch);

      return {
        item: community,
        score: this.calculateScore(
          content,
          0,
          engagement,
          recency,
          exactMatch,
          this.COMMUNITY_WEIGHTS,
        ),
        matchType,
      };
    });

    return matches.sort((a, b) => b.score - a.score);
  }

  rankGroups(
    groups: SearchResultGroup[],
    query: string,
  ): RankedResult<SearchResultGroup>[] {
    const matches = groups.map((group) => {
      const content = this.similarityService.calculateStringSimilarity(
        query,
        `${group.name} ${group.description || ''}`,
      );
      const engagement = this.calculateGroupEngagementScore(group);
      const recency = 0.5;
      const exactMatch = this.calculateExactMatch(query, group.name);

      const matchType = this.determineMatchType(content, exactMatch);

      return {
        item: group,
        score: this.calculateScore(
          content,
          0,
          engagement,
          recency,
          exactMatch,
          this.GROUP_WEIGHTS,
        ),
        matchType,
      };
    });

    return matches.sort((a, b) => b.score - a.score);
  }

  private calculateUserEngagementScore(user: SearchResultUser): number {
    const weights = {
      posts: 0.6,
      following: 0.4,
    };

    const postsCount = user._count?.posts || 0;
    const followingCount = user._count?.following || 0;

    const normalizedPosts = Math.min(postsCount / 100, 1);
    const normalizedFollowing = Math.min(followingCount / 500, 1);

    return (
      normalizedPosts * weights.posts +
      normalizedFollowing * weights.following
    );
  }

  private calculatePostEngagementScore(
    post: SearchResultPost,
    stats: EngagementStats,
    currentUserId?: string,
  ): number {
    const likesCount = post.likes.length;

    let weightedComments = 0;

    for (const comment of post.comments) {
      let weight = 1;

      // Normalização dinâmica para seguidores
      const followersCount = comment.user._count?.followers || 0;
      const normalizedFollowers =
        stats.maxFollowers > 0 ? followersCount / stats.maxFollowers : 0;

      // Escala dinâmica: entre 1 e 2
      weight *= 1 + normalizedFollowers;

      // Se o usuário atual segue o autor do comentário
      const isFollowed = comment.user.followers?.some(f => f.followedUserId === currentUserId);
      if (isFollowed) {
        weight *= 1.5;
      }

      weightedComments += weight;
    }

    const normalizedLikes =
      stats.maxLikes > 0 ? Math.min(likesCount / stats.maxLikes, 1) : 0;

    const normalizedComments =
      stats.maxComments > 0
        ? Math.min(weightedComments / stats.maxComments, 1)
        : 0;

    return normalizedLikes * 0.6 + normalizedComments * 0.4;
  }

  private calculateCommunityEngagementScore(community: SearchResultCommunity): number {
    const membersCount = community._count?.members || 0;
    const postsCount = community._count?.posts || 0;

    const normalizedMembers = Math.min(membersCount / 1000, 1);
    const normalizedPosts = Math.min(postsCount / 500, 1);

    return normalizedMembers * 0.7 + normalizedPosts * 0.3;
  }

  private calculateGroupEngagementScore(group: SearchResultGroup): number {
    const membersCount = group._count?.members || 0;
    const messagesCount = group._count?.messages || 0;

    const normalizedMembers = Math.min(membersCount / 100, 1);
    const normalizedMessages = Math.min(messagesCount / 1000, 1);

    return normalizedMembers * 0.6 + normalizedMessages * 0.4;
  }

  private calculateRecencyScore(date: Date): number {
    const now = new Date();
    const diffDays = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);
    return Math.exp(-diffDays / 30);
  }

  private calculateExactMatch(query: string, text: string): number {
    const normalizedQuery = query.toLowerCase().trim();
    const normalizedText = text.toLowerCase().trim();

    if (normalizedText === normalizedQuery) return 1.0;
    if (normalizedText.includes(normalizedQuery) || normalizedQuery.includes(normalizedText))
      return 0.8;
    return 0.0;
  }

  private determineMatchType(contentSimilarity: number, exactMatch: number): MatchType {
    if (exactMatch >= 0.8) return 'exact';
    if (contentSimilarity >= 0.7) return 'partial';
    return 'fuzzy';
  }
}
