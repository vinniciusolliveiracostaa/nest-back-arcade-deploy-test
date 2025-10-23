import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { GroupChatRepository } from "../../domain/repositories/group-chat.repository";
import { GroupChat } from "../../domain/entities/group-chat.entity";
import { GroupChatMember } from "../../domain/entities/group-chat-member.entity";
import {
  GroupChat as PrismaGroupChat,
  GroupChatMember as PrismaGroupChatMember,
} from "@prisma/client";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";

@Injectable()
export class PrismaGroupChatRepository implements GroupChatRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<GroupChat | null> {
    const groupChat = await this.prisma.groupChat.findUnique({
      where: { id },
    });
    return this.mapToDomain(groupChat);
  }

  async findByName(name: string): Promise<GroupChat | null> {
    const groupChat = await this.prisma.groupChat.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    return this.mapToDomain(groupChat);
  }

  async findByCommunityId(communityId: string): Promise<GroupChat[]> {
    const groupChats = await this.prisma.groupChat.findMany({
      where: { communityId },
    });
    return groupChats.map((gc) => this.mapToDomain(gc));
  }

  async findByMemberId(userId: string): Promise<GroupChat[]> {
    const groupChats = await this.prisma.groupChat.findMany({
      where: {
        members: {
          some: {
            userId: userId,
          },
        },
      },
    });
    return groupChats.map((gc) => this.mapToDomain(gc));
  }

  async findMembers(groupChatId: string): Promise<GroupChatMember[] | null> {
    const members = await this.prisma.groupChatMember.findMany({
      where: { groupChatId },
    });
    return members.map((m) => this.mapMemberToDomain(m));
  }

  async findMember(
    groupChatId: string,
    userId: string
  ): Promise<GroupChatMember | null> {
    const member = await this.prisma.groupChatMember.findUnique({
      where: { userId_groupChatId: { userId, groupChatId } },
    });
    return this.mapMemberToDomain(member);
  }

  async save(entity: GroupChat): Promise<GroupChat> {
    const createdChat = await this.prisma.groupChat.create({
      data: {
        id: entity.id,
        name: entity.name,
        description: entity.description,
        imageUrl: entity.imageUrl,
        communityId: entity.communityId,
        isPublic: entity.isPublic,
      },
    });
    return this.mapToDomain(createdChat);
  }

  async update(entity: GroupChat): Promise<GroupChat> {
    const updatedChat = await this.prisma.groupChat.update({
      where: { id: entity.id },
      data: {
        name: entity.name,
        description: entity.description,
        imageUrl: entity.imageUrl,
        isPublic: entity.isPublic,
      },
    });
    return this.mapToDomain(updatedChat);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.groupChat.delete({ where: { id } });
  }

  async addMember(member: GroupChatMember): Promise<void> {
    await this.prisma.groupChatMember.create({
      data: {
        userId: member.userId,
        groupChatId: member.groupChatId,
        role: member.role,
      },
    });
  }

  async removeMember(groupChatId: string, userId: string): Promise<void> {
    await this.prisma.groupChatMember.delete({
      where: { userId_groupChatId: { userId, groupChatId } },
    });
  }

  async updateMember(member: GroupChatMember): Promise<void> {
    await this.prisma.groupChatMember.update({
      where: {
        userId_groupChatId: {
          userId: member.userId,
          groupChatId: member.groupChatId,
        },
      },
      data: { role: member.role },
    });
  }

  async createGroupChat(
    groupChat: GroupChat,
    creatorId: string,
    invitedUserIds: string[]
  ): Promise<GroupChat> {
    const createdChat = await this.prisma.groupChat.create({
      data: {
        name: groupChat.name,
        description: groupChat.description,
        imageUrl: groupChat.imageUrl,
        isPublic: groupChat.isPublic,
        communityId: groupChat.communityId,
        members: {
          create: [
            { userId: creatorId, role: CommunityRole.ADMIN },
            ...invitedUserIds.map((id) => ({
              userId: id,
              role: CommunityRole.MEMBER,
            })),
          ],
        },
      },
    });
    return this.mapToDomain(createdChat);
  }

  async createGroupChatCommunity(
    groupChat: GroupChat,
    creatorId: string,
    communityId: string,
    invitedUserIds: string[] = []
  ): Promise<GroupChat> {
    const createdChat = await this.prisma.groupChat.create({
      data: {
        name: groupChat.name,
        description: groupChat.description,
        imageUrl: groupChat.imageUrl,
        isPublic: groupChat.isPublic,
        communityId,
        members: {
          create: [
            { userId: creatorId, role: CommunityRole.ADMIN },
            ...invitedUserIds.map((id) => ({
              userId: id,
              role: CommunityRole.MEMBER,
            })),
          ],
        },
      },
    });
    return this.mapToDomain(createdChat);
  }

  async updateGroupChat(
    groupChatId: string,
    data: Partial<GroupChat>
  ): Promise<GroupChat> {
    const updatedChat = await this.prisma.groupChat.update({
      where: { id: groupChatId },
      data: {
        name: data.name,
        description: data.description,
        imageUrl: data.imageUrl,
        isPublic: data.isPublic,
      },
    });
    return this.mapToDomain(updatedChat);
  }

  async getGroupChatsForCommunity(communityId: string): Promise<GroupChat[]> {
    return this.findByCommunityId(communityId);
  }

  async getGroupChat(groupChatId: string): Promise<GroupChat | null> {
    return this.findById(groupChatId);
  }

  async removeGroupChat(groupChatId: string): Promise<void> {
    await this.delete(groupChatId);
  }

  private mapToDomain(prismaChat: PrismaGroupChat): GroupChat | null {
    if (!prismaChat) return null;
    return new GroupChat(
      prismaChat.name,
      prismaChat.description,
      prismaChat.imageUrl,
      prismaChat.isPublic,
      prismaChat.communityId,
      prismaChat.id
    );
  }

  private mapMemberToDomain(
    prismaMember: PrismaGroupChatMember & {
      user?: { name: string; profileImage: string | null };
    }
  ): GroupChatMember | null {
    if (!prismaMember) return null;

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
      userData, // 4º parâmetro
      prismaMember.id, // 5º parâmetro
      prismaMember.createdAt,
      prismaMember.updatedAt
    );
  }
}
