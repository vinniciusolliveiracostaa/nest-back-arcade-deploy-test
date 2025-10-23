import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import {
  GroupChatMember,
  CommunityRole,
} from "../../domain/entities/group-chat-member.entity";
import { GroupChatMember as PrismaGroupChatMember } from "@prisma/client";

@Injectable()
export class PrismaGroupChatMemberRepository
  implements GroupChatMemberRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<GroupChatMember | null> {
    const member = await this.prisma.groupChatMember.findUnique({
      where: { id },
    });
    return this.mapToDomain(member);
  }

  async save(entity: GroupChatMember): Promise<GroupChatMember> {
    const data = {
      userId: entity.userId,
      groupChatId: entity.groupChatId,
      role: entity.role,
    };

    if (entity.id) {
      const updatedMember = await this.prisma.groupChatMember.update({
        where: { id: entity.id },
        data,
      });
      return this.mapToDomain(updatedMember);
    }

    const createdMember = await this.prisma.groupChatMember.create({ data });
    return this.mapToDomain(createdMember);
  }

  async update(entity: GroupChatMember): Promise<GroupChatMember> {
    const updatedMember = await this.prisma.groupChatMember.update({
      where: {
        id: entity.id,
      },
      data: {
        role: entity.role,
      },
    });
    return this.mapToDomain(updatedMember);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.groupChatMember.delete({ where: { id } });
  }

  async getGroupChatMembers(groupChatId: string): Promise<GroupChatMember[]> {
    const members = await this.prisma.groupChatMember.findMany({
      where: { groupChatId },
      include: {
        user: {
          select: {
            name: true,
            profileImage: true,
          },
        },
      },
    });
    return members.map((member) => this.mapToDomain(member));
  }

  async addGroupChatMember(member: GroupChatMember): Promise<GroupChatMember> {
    const newMember = await this.prisma.groupChatMember.create({
      data: {
        userId: member.userId,
        groupChatId: member.groupChatId,
        role: member.role,
      },
    });
    return this.mapToDomain(newMember);
  }

  async removeGroupChatMember(
    groupChatId: string,
    userId: string
  ): Promise<void> {
    await this.prisma.groupChatMember.delete({
      where: {
        userId_groupChatId: {
          userId,
          groupChatId,
        },
      },
    });
  }

  async updateGroupChatMemberRole(
    groupChatId: string,
    userId: string,
    newRole: CommunityRole
  ): Promise<GroupChatMember> {
    const member = await this.prisma.groupChatMember.findFirst({
      where: { userId, groupChatId },
    });

    if (!member) {
      return null;
    }

    const updatedMember = await this.prisma.groupChatMember.update({
      where: {
        id: member.id,
      },
      data: {
        role: newRole,
      },
    });
    return this.mapToDomain(updatedMember);
  }

  async joinGroupChat(
    groupChatId: string,
    userId: string
  ): Promise<GroupChatMember> {
    const member = await this.prisma.groupChatMember.create({
      data: {
        userId,
        groupChatId,
        role: CommunityRole.MEMBER,
      },
    });
    return this.mapToDomain(member);
  }

  async leaveGroupChat(groupChatId: string, userId: string): Promise<void> {
    await this.removeGroupChatMember(groupChatId, userId);
  }

  async isMember(groupChatId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.groupChatMember.findUnique({
      where: {
        userId_groupChatId: {
          userId,
          groupChatId,
        },
      },
    });
    return !!member;
  }

  async getMemberRole(
    groupChatId: string,
    userId: string
  ): Promise<CommunityRole | null> {
    const member = await this.prisma.groupChatMember.findUnique({
      where: {
        userId_groupChatId: {
          userId,
          groupChatId,
        },
      },
    });
    return member ? (member.role as CommunityRole) : null;
  }

  async findByUserAndGroupChat(
    userId: string,
    groupChatId: string
  ): Promise<GroupChatMember | null> {
    const member = await this.prisma.groupChatMember.findUnique({
      where: {
        userId_groupChatId: {
          userId,
          groupChatId,
        },
      },
    });
    return this.mapToDomain(member);
  }

  private mapToDomain(
    prismaMember: PrismaGroupChatMember & {
      user?: { name: string; profileImage: string | null };
    }
  ): GroupChatMember | null {
    if (!prismaMember) {
      return null;
    }

    const userData = prismaMember.user
      ? {
          name: prismaMember.user.name,
          imageUrl: prismaMember.user.profileImage ?? undefined,
        }
      : undefined;

    return new GroupChatMember(
      prismaMember.userId,
      prismaMember.groupChatId,
      prismaMember.role as CommunityRole,
      userData,
      prismaMember.id,
      prismaMember.createdAt,
      prismaMember.updatedAt
    );
  }
}
