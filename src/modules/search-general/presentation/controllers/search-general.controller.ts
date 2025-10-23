import {
  Controller,
  Get,
  Query,
  ValidationPipe,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { SearchAllUseCase } from "../../application/use-cases/search-all.use-case";
import { SearchUsersUseCase } from "../../application/use-cases/search-users.use-case";
import { SearchPostsUseCase } from "../../application/use-cases/search-posts.use-case";
import { SearchCommunitiesUseCase } from "../../application/use-cases/search-communities.use-case";
import { SearchGroupsUseCase } from "../../application/use-cases/search-groups.use-case";
import { SearchQueryDto } from "../dto/search-query.dto";
import {
  SearchResponseDto,
  UserSearchResponseDto,
  PostSearchResponseDto,
  CommunitySearchResponseDto,
  GroupSearchResponseDto,
} from "../dto/search-response.dto";

@Controller("search")
export class SearchGeneralController {
  constructor(
    private readonly searchAllUseCase: SearchAllUseCase,
    private readonly searchUsersUseCase: SearchUsersUseCase,
    private readonly searchPostsUseCase: SearchPostsUseCase,
    private readonly searchCommunitiesUseCase: SearchCommunitiesUseCase,
    private readonly searchGroupsUseCase: SearchGroupsUseCase
  ) {}

  @UseGuards(AuthGuard("jwt"))
  @Get()
  async search(
    @Query(ValidationPipe) searchQuery: SearchQueryDto,
    @Req() req: any
  ): Promise<SearchResponseDto> {
    const userId = req.user?.id;
    return this.searchAllUseCase.execute(searchQuery.q, userId, {
      page: searchQuery.page,
      limit: searchQuery.limit,
    });
  }

  @Get("users")
  async searchUsers(
    @Query(ValidationPipe) searchQuery: SearchQueryDto
  ): Promise<UserSearchResponseDto> {
    const limit = searchQuery.limit || 10;
    const page = searchQuery.page || 1;

    const data = await this.searchUsersUseCase.execute(
      searchQuery.q,
      page,
      limit
    );

    return {
      data,
      total: data.length,
    };
  }

  @UseGuards(AuthGuard("jwt"))
  @Get("posts")
  async searchPosts(
    @Query(ValidationPipe) searchQuery: SearchQueryDto,
    @Req() req: any
  ): Promise<PostSearchResponseDto> {
    const userId = req.user?.id;

    const limit = searchQuery.limit || 10;
    const page = searchQuery.page || 1;

    const posts = await this.searchPostsUseCase.execute(
      searchQuery.q,
      page,
      limit,
      userId
    );

    return {
      data: posts,
      total: posts.length, // ou você pode retornar total real de DB se tiver
    };
  }

  @Get("communities")
  async searchCommunities(
    @Query(ValidationPipe) searchQuery: SearchQueryDto
  ): Promise<CommunitySearchResponseDto> {
    const limit = searchQuery.limit || 10;
    const page = searchQuery.page || 1;

    const data = await this.searchCommunitiesUseCase.execute(
      searchQuery.q,
      page,
      limit
    );

    return {
      data,
      total: data.length,
    };
  }

  @Get("groups")
  async searchGroups(
    @Query(ValidationPipe) searchQuery: SearchQueryDto
  ): Promise<GroupSearchResponseDto> {
    const limit = searchQuery.limit || 10;
    const page = searchQuery.page || 1;

    const data = await this.searchGroupsUseCase.execute(
      searchQuery.q,
      page,
      limit
    );

    return {
      data,
      total: data.length,
    };
  }
}
