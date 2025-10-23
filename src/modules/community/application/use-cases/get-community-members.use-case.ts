import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface GetCommunityMembersInput {
  communityId: string;
  page?: number;
  pageSize?: number;
}

export interface CommunityMember {
  userId: string;
  name: string;
  profileImage?: string;
  role: string;
  joinedAt: Date;
}

export interface GetCommunityMembersOutput {
  members: CommunityMember[];
  total: number;
  page: number;
  pageSize: number;
}

@Injectable()
export class GetCommunityMembersUseCase
  implements UseCase<GetCommunityMembersInput, GetCommunityMembersOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(
    input: GetCommunityMembersInput
  ): Promise<GetCommunityMembersOutput> {
    const page = input.page || 1;
    const pageSize = input.pageSize || 20;

    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Buscar membros com paginação
    const skip = (page - 1) * pageSize;

    const [members, total] = await Promise.all([
      this.prisma.communityMember.findMany({
        where: { communityId: input.communityId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              profileImage: true,
            },
          },
        },
        orderBy: [
          { role: "asc" }, // Admins primeiro
          { joinedAt: "asc" }, // Membros mais antigos primeiro
        ],
        skip,
        take: pageSize,
      }),
      this.prisma.communityMember.count({
        where: { communityId: input.communityId },
      }),
    ]);

    const formattedMembers: CommunityMember[] = members.map((member) => ({
      userId: member.userId,
      name: member.user.name,
      profileImage: member.user.profileImage,
      role: member.role,
      joinedAt: member.joinedAt,
    }));

    return {
      members: formattedMembers,
      total,
      page,
      pageSize,
    };
  }
}
