import { Injectable, Inject } from "@nestjs/common";
import { ISearchRepository } from "../../domain/repositories/search.repository.interface";
import { IRankingService } from "../../domain/services/ranking.service.interface";
import {
  RankedResult,
  SearchResultPost,
} from "../../domain/entities/search-result.entity";
import { isPostLikedByUser } from "../../../shared/utils/isliked.util";

@Injectable()
export class SearchPostsUseCase {
  constructor(
    @Inject("ISearchRepository")
    private readonly searchRepository: ISearchRepository,
    @Inject("IRankingService")
    private readonly rankingService: IRankingService
  ) {}

  // search-posts.use-case.ts
  async execute(
    query: string,
    page = 1,
    limit = 20,
    currentUserId?: string
  ): Promise<RankedResult<SearchResultPost & { isLiked?: boolean }>[]> {
    if (!query.trim()) return [];

    const sanitizedQuery = query.replace(
      /[^a-zA-Z0-9@.\sçáàâãéêíóôõúüñ]/gi,
      ""
    );
    const lowerQuery = sanitizedQuery.toLowerCase();

    const [posts, stats] = await Promise.all([
      this.searchRepository.findPosts(sanitizedQuery),
      this.searchRepository.getEngagementStats(),
    ]);

    const ranked = this.rankingService.rankPosts(posts, lowerQuery, stats);

    // Mapear isLiked - garantir que likes sejam um array
    const mapped = ranked.map((post) => {
      // Normalizar likes para array
      const likesArray = Array.isArray(post.item.likes)
        ? post.item.likes
        : post.item.likes
          ? [post.item.likes]
          : [];

      return {
        ...post,
        item: {
          ...post.item,
          likes: likesArray, // garantir que seja array
          isLiked: isPostLikedByUser(likesArray, currentUserId),
        },
      };
    });

    const start = (page - 1) * limit;
    return mapped.slice(start, start + limit);
  }
}
