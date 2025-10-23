import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

import { SearchGeneralController } from './presentation/controllers/search-general.controller';

import { SearchAllUseCase } from './application/use-cases/search-all.use-case';
import { SearchUsersUseCase } from './application/use-cases/search-users.use-case';
import { SearchPostsUseCase } from './application/use-cases/search-posts.use-case';
import { SearchCommunitiesUseCase } from './application/use-cases/search-communities.use-case';
import { SearchGroupsUseCase } from './application/use-cases/search-groups.use-case';

import { PrismaSearchRepository } from './domain/repositories/prisma-search.repository';
import { SimilarityService } from './domain/services/similarity.service';
import { RankingService } from './domain/services/ranking.service';

@Module({
  controllers: [SearchGeneralController],
  providers: [
    PrismaService,
    
    SearchAllUseCase,
    SearchUsersUseCase,
    SearchPostsUseCase,
    SearchCommunitiesUseCase,
    SearchGroupsUseCase,

    {
      provide: 'ISearchRepository',
      useClass: PrismaSearchRepository,
    },
    {
      provide: 'ISimilarityService',
      useClass: SimilarityService,
    },
    {
      provide: 'IRankingService',
      useClass: RankingService,
    },
  ],
  exports: [
    SearchAllUseCase,
    SearchUsersUseCase,
    SearchPostsUseCase,
    SearchCommunitiesUseCase,
    SearchGroupsUseCase,
  ],
})
export class SearchGeneralModule {}