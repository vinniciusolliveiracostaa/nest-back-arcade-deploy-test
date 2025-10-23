import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { CommunityRepository } from "../../domain/repositories/community.repository";
import { COMMUNITY_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";
import { CommunityRole } from "../../domain/enums/community-role.enum";

export interface UpdateMemberRoleInput {
  userId: string; // Usuário que está fazendo a alteração (admin)
  communityId: string;
  memberId: string; // Usuário cujo papel será alterado
  newRole: string;
}

export interface UpdateMemberRoleOutput {
  message: string;
  member: {
    userId: string;
    communityId: string;
    role: string;
    updatedAt: Date;
  };
}

@Injectable()
export class UpdateMemberRoleUseCase
  implements UseCase<UpdateMemberRoleInput, UpdateMemberRoleOutput>
{
  constructor(
    @Inject(COMMUNITY_REPOSITORY_TOKEN)
    private readonly communityRepository: CommunityRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: UpdateMemberRoleInput): Promise<UpdateMemberRoleOutput> {
    // Validar papel
    const validRoles = Object.values(CommunityRole);
    if (!validRoles.includes(input.newRole as CommunityRole)) {
      throw new BadRequestException(
        `Papel inválido. Use: ${validRoles.join(", ")}`
      );
    }

    // Verificar se a comunidade existe
    const community = await this.communityRepository.findById(
      input.communityId
    );
    if (!community) {
      throw new NotFoundException("Comunidade não encontrada");
    }

    // Verificar se o usuário que está alterando tem permissão (deve ser admin)
    const adminMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.userId,
          communityId: input.communityId,
        },
      },
    });

    if (!adminMember || adminMember.role !== "ADMIN") {
      throw new ForbiddenException(
        "Apenas administradores podem alterar papéis"
      );
    }

    // Verificar se o membro a ser alterado existe na comunidade
    const targetMember = await this.prisma.communityMember.findUnique({
      where: {
        userId_communityId: {
          userId: input.memberId,
          communityId: input.communityId,
        },
      },
    });

    if (!targetMember) {
      throw new NotFoundException("Membro não encontrado na comunidade");
    }

    // Impedir que o último admin remova seu próprio status de admin
    if (
      input.userId === input.memberId &&
      targetMember.role === "ADMIN" &&
      input.newRole !== "ADMIN"
    ) {
      const adminCount = await this.prisma.communityMember.count({
        where: {
          communityId: input.communityId,
          role: "ADMIN",
        },
      });

      if (adminCount <= 1) {
        throw new ForbiddenException(
          "Não é possível remover o status de admin do último administrador"
        );
      }
    }

    // Atualizar o papel do membro
    const updatedMember = await this.prisma.communityMember.update({
      where: {
        userId_communityId: {
          userId: input.memberId,
          communityId: input.communityId,
        },
      },
      data: {
        role: input.newRole as CommunityRole,
      },
    });

    return {
      message: `Papel do membro atualizado para ${input.newRole} com sucesso`,
      member: {
        userId: updatedMember.userId,
        communityId: updatedMember.communityId,
        role: updatedMember.role,
        updatedAt: updatedMember.joinedAt, // Usando joinedAt como proxy para updatedAt
      },
    };
  }
}
