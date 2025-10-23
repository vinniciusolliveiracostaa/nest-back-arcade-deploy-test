import { Module } from '@nestjs/common'

// Application Layer
import { CreateCommunityUseCase } from './application/use-cases/create-community.use-case'
import { FindAllCommunitiesUseCase } from './application/use-cases/find-all-communities.use-case'
import { FindCommunityByIdUseCase } from './application/use-cases/find-community-by-id.use-case'
import { JoinCommunityUseCase } from './application/use-cases/join-community.use-case'
import { LeaveCommunityUseCase } from './application/use-cases/leave-community.use-case'
import { GetCommunityMembersUseCase } from './application/use-cases/get-community-members.use-case'
import { UpdateCommunityUseCase } from './application/use-cases/update-community.use-case'
import { DeleteCommunityUseCase } from './application/use-cases/delete-community.use-case'

// New Use Cases
import { UpdateMemberRoleUseCase } from './application/use-cases/update-member-role.use-case'
import { UploadCommunityImageUseCase } from './application/use-cases/upload-community-image.use-case'
import { RemoveCommunityImageUseCase } from './application/use-cases/remove-community-image.use-case'
import { RequestToJoinCommunityUseCase } from './application/use-cases/request-to-join-community.use-case'
import { HandleJoinRequestUseCase } from './application/use-cases/handle-join-request.use-case'
import { GetPendingJoinRequestsUseCase } from './application/use-cases/get-pending-join-requests.use-case'

// Infrastructure Layer
import { PrismaCommunityRepository } from './infrastructure/repositories/prisma-community.repository'
import { CommunityHybridImageUploadService } from './infrastructure/services/hybrid-image-upload.service'

// Presentation Layer
import { CommunityController } from './presentation/controllers/community.controller'

// Domain Interfaces and Tokens
import { CommunityRepository } from './domain/repositories/community.repository'
import { ImageUploadService } from '../posts/domain/services/image-upload.service'
import {
  COMMUNITY_REPOSITORY_TOKEN,
  COMMUNITY_IMAGE_UPLOAD_SERVICE_TOKEN,
} from './domain/repositories/tokens'

// Shared Modules
import { PrismaModule } from '../../prisma/prisma.module'
import { CloudinarysModule } from '../cloudinarys/cloudinarys.module'
import { FindMyCommunitiesUseCase } from './application/use-cases/find-my-communities.use-case'

@Module({
  imports: [PrismaModule, CloudinarysModule],
  controllers: [CommunityController],
  providers: [
    // Use Cases
    CreateCommunityUseCase,
    FindAllCommunitiesUseCase,
    FindCommunityByIdUseCase,
    JoinCommunityUseCase,
    LeaveCommunityUseCase,
    GetCommunityMembersUseCase,
    UpdateCommunityUseCase,
    DeleteCommunityUseCase,

    // New Use Cases
    UpdateMemberRoleUseCase,
    FindMyCommunitiesUseCase,
    UploadCommunityImageUseCase,
    RemoveCommunityImageUseCase,
    RequestToJoinCommunityUseCase,
    HandleJoinRequestUseCase,
    GetPendingJoinRequestsUseCase,

    // Repository Implementations
    {
      provide: COMMUNITY_REPOSITORY_TOKEN,
      useClass: PrismaCommunityRepository,
    },

    // Service Implementations
    {
      provide: COMMUNITY_IMAGE_UPLOAD_SERVICE_TOKEN,
      useClass: CommunityHybridImageUploadService,
    },
  ],
  exports: [
    // Use Cases for other modules if needed
    CreateCommunityUseCase,
    FindMyCommunitiesUseCase,
    FindAllCommunitiesUseCase,
    FindCommunityByIdUseCase,
    JoinCommunityUseCase,
    LeaveCommunityUseCase,
    GetCommunityMembersUseCase,
    UpdateMemberRoleUseCase,
    UploadCommunityImageUseCase,
    RemoveCommunityImageUseCase,
    RequestToJoinCommunityUseCase,
    HandleJoinRequestUseCase,
    GetPendingJoinRequestsUseCase,

    // Repository token for other modules
    COMMUNITY_REPOSITORY_TOKEN,
  ],
})
export class CommunityModule {}
