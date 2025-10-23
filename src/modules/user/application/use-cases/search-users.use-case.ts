import { Inject, Injectable, BadRequestException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { USER_PROFILE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface SearchUsersInput {
  query: string;
  currentUserId: string;
  page?: number;
  pageSize?: number;
  filters?: {
    location?: string;
    joinedAfter?: Date;
    joinedBefore?: Date;
    hasProfileImage?: boolean;
    isVerified?: boolean;
  };
  sortBy?: "relevance" | "name" | "joinDate" | "activity";
  sortOrder?: "asc" | "desc";
}

export interface UserSearchResult {
  id: string;
  name: string;
  email: string;
  profileImage?: string;
  description?: string;
  joinedAt: Date;
  isFollowed: boolean;
  mutualFollowersCount: number;
  relevanceScore: number;
}

export interface SearchUsersOutput {
  users: UserSearchResult[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  searchMetadata: {
    query: string;
    executionTime: number;
    suggestions: string[];
    filters: any;
  };
}

@Injectable()
export class SearchUsersUseCase
  implements UseCase<SearchUsersInput, SearchUsersOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository
  ) {}

  async execute(input: SearchUsersInput): Promise<SearchUsersOutput> {
    const startTime = Date.now();
    const {
      query,
      currentUserId,
      page = 1,
      pageSize = 10,
      filters,
      sortBy = "relevance",
      sortOrder = "desc",
    } = input;

    // Validação básica
    if (!query || query.trim().length < 2) {
      throw new Error("Query deve ter pelo menos 2 caracteres");
    }

    // Buscar usuários usando método existente
    const users = await this.userProfileRepository.searchUsers({
      name: query,
      limit: pageSize * 3, // Buscar mais para permitir filtros
    });

    // Filtrar usuário atual
    const filteredUsers = users.filter((user) => user.id !== currentUserId);

    // Aplicar filtros simples
    let finalUsers = filteredUsers;

    if (filters?.hasProfileImage !== undefined) {
      finalUsers = finalUsers.filter((user) =>
        filters.hasProfileImage ? !!user.profileImage : !user.profileImage
      );
    }

    // Calcular relevância e adicionar campos necessários
    const usersWithMetadata = finalUsers.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email.toString(),
      profileImage: user.profileImage?.toString(),
      description: user.description?.toString(),
      joinedAt: new Date(), // Simplificado
      isFollowed: false, // Simplificado
      mutualFollowersCount: 0, // Simplificado
      relevanceScore: this.calculateRelevance(user, query),
    }));

    // Aplicar ordenação
    usersWithMetadata.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return sortOrder === "asc"
            ? a.name.localeCompare(b.name)
            : b.name.localeCompare(a.name);
        case "relevance":
        default:
          return sortOrder === "asc"
            ? a.relevanceScore - b.relevanceScore
            : b.relevanceScore - a.relevanceScore;
      }
    });

    // Aplicar paginação
    const offset = (page - 1) * pageSize;
    const paginatedUsers = usersWithMetadata.slice(offset, offset + pageSize);
    const totalCount = usersWithMetadata.length;
    const totalPages = Math.ceil(totalCount / pageSize);

    const executionTime = Date.now() - startTime;

    return {
      users: paginatedUsers,
      pagination: {
        total: totalCount,
        page,
        pageSize,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
      searchMetadata: {
        query: query.trim(),
        executionTime,
        suggestions: this.generateSuggestions(query),
        filters: filters || {},
      },
    };
  }

  private calculateRelevance(user: any, query: string): number {
    let score = 0;
    const lowerQuery = query.toLowerCase();
    const userName = user.name.toString().toLowerCase();
    const userEmail = user.email.toString().toLowerCase();

    // Nome match exato
    if (userName === lowerQuery) score += 100;
    // Nome começando com query
    else if (userName.startsWith(lowerQuery)) score += 80;
    // Nome contendo query
    else if (userName.includes(lowerQuery)) score += 60;

    // Email match
    if (userEmail.includes(lowerQuery)) score += 40;

    // Descrição match
    if (user.description?.toString().toLowerCase().includes(lowerQuery))
      score += 20;

    return score;
  }

  private generateSuggestions(query: string): string[] {
    // Sugestões simples baseadas na query
    const suggestions = [];

    if (query.length >= 2) {
      suggestions.push(`${query}*`);
      suggestions.push(`*${query}*`);
    }

    return suggestions.slice(0, 3);
  }
}
