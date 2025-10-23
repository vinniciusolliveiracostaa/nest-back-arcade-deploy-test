import {
  Inject,
  Injectable,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { Community } from '../../domain/entities/community.entity'
import { CommunityRepository } from '../../domain/repositories/community.repository'
import {
  COMMUNITY_REPOSITORY_TOKEN,
  COMMUNITY_IMAGE_UPLOAD_SERVICE_TOKEN,
  COMMUNITY_MEMBER_REPOSITORY_TOKEN,
} from '../../domain/repositories/tokens'
import {
  CommunityName,
  CommunityDescription,
  CommunityCategory,
} from '../../domain/value-objects'
import { ImageUploadService } from '../../../../shared/domain/services/image-upload.service'
import { CommunityMemberRepository } from '../../domain/repositories/community-member.repository'
import { PrismaService } from 'src/prisma/prisma.service'

export interface CreateCommunityInput {
  name: string
  createdByUserId: string
  category: string
  description?: string
  isPublic?: boolean
  image?: Express.Multer.File
}

export interface CreateCommunityOutput {
  id: string
  name: string
  description?: string
  imageUrl?: string
  category: string
  isPublic: boolean
  createdByUserId: string
  membersCount: number
  postsCount: number
  createdAt: Date
  updatedAt: Date
}

@Injectable()
export class CreateCommunityUseCase
  implements UseCase<CreateCommunityInput, CreateCommunityOutput>
{
  private readonly logger = new Logger(CreateCommunityUseCase.name)

  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService,
    @Inject(COMMUNITY_IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly imageUploadService: ImageUploadService,
  ) {}

  async execute(input: CreateCommunityInput): Promise<CreateCommunityOutput> {
    try {
      // Verificar se já existe uma comunidade com o mesmo nome
      const existingCommunity = await this.communityRepository.existsByName(
        input.name,
      )
      if (existingCommunity) {
        throw new ConflictException('Já existe uma comunidade com este nome')
      }

      let imageUrl: string | undefined

      // Upload da imagem se fornecida
      if (input.image) {
        const uploadResult = await this.imageUploadService.uploadPostImage(
          input.image,
        )
        imageUrl = uploadResult.secure_url
      }

      // Criar a entidade Community
      const community = Community.create(
        input.name,
        input.category,
        input.createdByUserId,
        input.description,
        {
          // description será passado como parâmetro separado
          imageUrl,
          isPrivate: !input.isPublic,
        },
      )
      const membership = await this.prisma.communityMember.create({
        data: {
          userId: input.createdByUserId,
          communityId: community.id,
          role: 'ADMIN',
        },
      })

      // Salvar no repositório
      const savedCommunity = await this.communityRepository.save(community)

      this.logger.log(`Comunidade criada com sucesso: ${savedCommunity.id}`)
      return {
        id: savedCommunity.id,
        name: savedCommunity.name,
        description: savedCommunity.description,
        imageUrl: savedCommunity.imageUrl,
        category: savedCommunity.category,
        isPublic: savedCommunity.isPublic,
        createdByUserId: savedCommunity.createdByUserId,
        membersCount: savedCommunity.membersCount,
        postsCount: savedCommunity.postsCount,
        createdAt: savedCommunity.createdAt,
        updatedAt: savedCommunity.updatedAt,
      }
    } catch (error) {
      if (
        error.message.includes('Community name') ||
        error.message.includes('Community description') ||
        error.message.includes('Community category')
      ) {
        throw new BadRequestException(`Erro de validação: ${error.message}`)
      }

      if (error instanceof ConflictException) {
        throw error
      }

      this.logger.error('Erro ao criar comunidade:', error)
      throw new BadRequestException(
        `Erro ao criar comunidade: ${error.message}`,
      )
    }
  }
}
