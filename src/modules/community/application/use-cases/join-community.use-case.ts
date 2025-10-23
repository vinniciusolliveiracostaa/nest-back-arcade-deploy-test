import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { CommunityRepository } from '../../domain/repositories/community.repository'
import { COMMUNITY_REPOSITORY_TOKEN } from '../../domain/repositories/tokens'
import { PrismaService } from '../../../../prisma/prisma.service'

export interface JoinCommunityInput {
  userId: string
  communityId: string
}

export interface JoinCommunityOutput {
  message: string
  membership: {
    userId: string
    communityId: string
    role: string
    joinedAt: Date
  }
}

@Injectable()
export class JoinCommunityUseCase
  implements UseCase<JoinCommunityInput, JoinCommunityOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(input: JoinCommunityInput): Promise<JoinCommunityOutput> {
    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(input.communityId)
    if (!community) {
      throw new NotFoundException('Comunidade não encontrada')
    }

    // Verificar se a comunidade é pública
    if (!community.isPublic) {
      throw new ForbiddenException(
        'Esta comunidade é privada. Uma solicitação de entrada é necessária.',
      )
    }

    // Verificar se o usuário já é membro
    const existingMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    })

    if (existingMember) {
      throw new ConflictException('Você já é membro desta comunidade')
    }

    // Criar o membro da comunidade
    const membership = await this.prisma.communityMember.create({
      data: {
        userId: input.userId,
        communityId: input.communityId,
        role: 'MEMBER',
      },
    })

    return {
      message: 'Você entrou na comunidade com sucesso',
      membership: {
        userId: membership.userId,
        communityId: membership.communityId,
        role: membership.role,
        joinedAt: membership.joinedAt,
      },
    }
  }
}
