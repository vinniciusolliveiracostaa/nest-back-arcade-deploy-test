import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseInterceptors,
  UploadedFiles,
  Query,
  BadRequestException,
  Patch,
  Req,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'

// Use Cases
import { CreateCommunityUseCase } from '../../application/use-cases/create-community.use-case'
import { FindAllCommunitiesUseCase } from '../../application/use-cases/find-all-communities.use-case'
import { FindCommunityByIdUseCase } from '../../application/use-cases/find-community-by-id.use-case'
import { JoinCommunityUseCase } from '../../application/use-cases/join-community.use-case'
import { LeaveCommunityUseCase } from '../../application/use-cases/leave-community.use-case'
import { GetCommunityMembersUseCase } from '../../application/use-cases/get-community-members.use-case'
import { UpdateCommunityUseCase } from '../../application/use-cases/update-community.use-case'
import { DeleteCommunityUseCase } from '../../application/use-cases/delete-community.use-case'

// New Use Cases
import { UpdateMemberRoleUseCase } from '../../application/use-cases/update-member-role.use-case'
import { UploadCommunityImageUseCase } from '../../application/use-cases/upload-community-image.use-case'
import { RemoveCommunityImageUseCase } from '../../application/use-cases/remove-community-image.use-case'
import { RequestToJoinCommunityUseCase } from '../../application/use-cases/request-to-join-community.use-case'
import { HandleJoinRequestUseCase } from '../../application/use-cases/handle-join-request.use-case'
import { GetPendingJoinRequestsUseCase } from '../../application/use-cases/get-pending-join-requests.use-case'

// DTOs
import { CreateCommunityDto } from '../dtos/create-community.dto'
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard'
import { FindMyCommunitiesUseCase } from '../../application/use-cases/find-my-communities.use-case'

@Controller('communities')
@UseGuards(JwtAuthGuard)
export class CommunityController {
  constructor(
    private readonly createCommunityUseCase: CreateCommunityUseCase,
    private readonly findAllCommunitiesUseCase: FindAllCommunitiesUseCase,
    private readonly findCommunityByIdUseCase: FindCommunityByIdUseCase,
    private readonly joinCommunityUseCase: JoinCommunityUseCase,
    private readonly leaveCommunityUseCase: LeaveCommunityUseCase,
    private readonly getCommunityMembersUseCase: GetCommunityMembersUseCase,
    private readonly updateCommunityUseCase: UpdateCommunityUseCase,
    private readonly deleteCommunityUseCase: DeleteCommunityUseCase,
    // New Use Cases
    private readonly updateMemberRoleUseCase: UpdateMemberRoleUseCase,
    private readonly findMyCommunitiesUseCase: FindMyCommunitiesUseCase,
    private readonly uploadCommunityImageUseCase: UploadCommunityImageUseCase,
    private readonly removeCommunityImageUseCase: RemoveCommunityImageUseCase,
    private readonly requestToJoinCommunityUseCase: RequestToJoinCommunityUseCase,
    private readonly handleJoinRequestUseCase: HandleJoinRequestUseCase,
    private readonly getPendingJoinRequestsUseCase: GetPendingJoinRequestsUseCase,
  ) {}

  private validateUser(req: any): string {
    const userId = req.user?.id
    if (!userId) {
      throw new UnauthorizedException('User not authenticated')
    }
    return userId
  }

  @Post()
  @UseInterceptors(FileFieldsInterceptor([{ name: 'image', maxCount: 1 }]))
  async create(
    @Body() createCommunityDto: CreateCommunityDto,
    @Req() req: any,
    @UploadedFiles()
    files?: {
      image?: Express.Multer.File[]
    },
  ) {
    const createdByUserId = this.validateUser(req)
    return this.createCommunityUseCase.execute({
      name: createCommunityDto.name,
      description: createCommunityDto.description,
      category: createCommunityDto.category,
      isPublic: createCommunityDto.isPublic,
      createdByUserId,
      image: files.image[0],
    })
  }

  @Get()
  async findAll() {
    return this.findAllCommunitiesUseCase.execute({})
  }

  @Get('my-communities')
  async getMyCommunities(@Req() req: any) {
    const userId = this.validateUser(req)
    return this.findMyCommunitiesUseCase.execute({ userId })
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.findCommunityByIdUseCase.execute({ communityId: id })
  }

  @Patch(':id')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'image', maxCount: 1 }]))
  async update(
    @Param('id') id: string,
    @Body()
    updateData: {
      name?: string
      description?: string
      category?: string
      isPublic?: boolean
    },
    @Req() req: any,
    @UploadedFiles()
    files?: {
      image?: Express.Multer.File[]
    },
  ) {
    const userId = this.validateUser(req)
    return this.updateCommunityUseCase.execute({
      communityId: id,
      userId,
      ...updateData,
    })
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.deleteCommunityUseCase.execute({
      communityId: id,
      userId,
    })
  }

  @Post(':id/join')
  async join(@Param('id') id: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.joinCommunityUseCase.execute({
      userId,
      communityId: id,
    })
  }

  @Delete(':id/leave')
  async leave(@Param('id') id: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.leaveCommunityUseCase.execute({
      userId,
      communityId: id,
    })
  }

  @Get(':id/members')
  async getMembers(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.getCommunityMembersUseCase.execute({
      communityId: id,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    })
  }

  @Patch(':id/members/:memberId/role')
  async updateMemberRole(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Body() body: { newRole: string },
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.updateMemberRoleUseCase.execute({
      userId,
      communityId: id,
      memberId,
      newRole: body.newRole,
    })
  }

  @Post(':id/upload-image')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'image', maxCount: 1 }]))
  async uploadImage(
    @Param('id') id: string,
    @Req() req: any,
    @UploadedFiles()
    files?: {
      image?: Express.Multer.File[]
    },
  ) {
    const userId = this.validateUser(req)

    if (!files?.image?.[0]) {
      throw new BadRequestException('Nenhum arquivo de imagem foi enviado')
    }

    return this.uploadCommunityImageUseCase.execute({
      userId,
      communityId: id,
      file: files.image[0],
    })
  }

  @Delete(':id/image')
  async removeImage(@Param('id') id: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.removeCommunityImageUseCase.execute({
      userId,
      communityId: id,
    })
  }

  // Endpoints relacionados a solicitações de entrada
  @Post('request-to-join')
  async requestToJoin(
    @Body() body: { communityId: string; message?: string },
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.requestToJoinCommunityUseCase.execute({
      userId,
      communityId: body.communityId,
      message: body.message,
    })
  }

  @Post('join-requests/:requestId/handle')
  async handleJoinRequest(
    @Param('requestId') requestId: string,
    @Body() body: { approve: boolean },
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.handleJoinRequestUseCase.execute({
      adminUserId: userId,
      requestId,
      approve: body.approve,
    })
  }

  @Get(':id/join-requests')
  async getJoinRequests(
    @Param('id') id: string,
    @Req() req: any,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const userId = this.validateUser(req)
    return this.getPendingJoinRequestsUseCase.execute({
      userId,
      communityId: id,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    })
  }
}
