import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { GroupMessage } from "../../domain/entities/group-message.entity";
import { GroupMessageRepository } from "../../domain/repositories/group-message.repository";
import { GroupMessage as PrismaGroupMessage } from "@prisma/client";

@Injectable()
export class PrismaGroupMessageRepository implements GroupMessageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(entity: GroupMessage): Promise<GroupMessage> {
    const result = await this.prisma.groupMessage.create({
      data: {
        userId: entity.userId,
        groupChatId: entity.groupChatId,
        content: entity.content,
        imageUrl: entity.imageUrl,
      },
    });

    return this.mapToDomain(result);
  }

  async save(entity: GroupMessage): Promise<GroupMessage> {
    if (entity.id) {
      return this.update(entity);
    } else {
      return this.create(entity);
    }
  }

  async findById(id: string): Promise<GroupMessage | null> {
    const result = await this.prisma.groupMessage.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            name: true,
            profileImage: true,
          },
        },
      },
    });

    if (!result) return null;
    return this.mapToDomain(result);
  }

  async findAll(): Promise<GroupMessage[]> {
    const results = await this.prisma.groupMessage.findMany({
      include: {
        user: {
          select: {
            name: true,
            profileImage: true,
          },
        },
      },
    });
    return results.map((result) => this.mapToDomain(result));
  }

  async update(entity: GroupMessage): Promise<GroupMessage> {
    const result = await this.prisma.groupMessage.update({
      where: { id: entity.id },
      data: {
        content: entity.content,
        imageUrl: entity.imageUrl,
      },
      include: {
        user: {
          select: {
            name: true,
            profileImage: true,
          },
        },
      },
    });

    return this.mapToDomain(result);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.groupMessage.delete({
      where: { id },
    });
  }

  async sendGroupMessage(groupMessage: GroupMessage): Promise<GroupMessage> {
    return this.create(groupMessage);
  }

  async getGroupMessages(groupChatId: string): Promise<GroupMessage[]> {
    const results = await this.prisma.groupMessage.findMany({
      where: { groupChatId },
      include: {
        user: {
          select: {
            name: true,
            profileImage: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return results.map((result) => this.mapToDomain(result));
  }

  async findMessageWithDetails(messageId: string): Promise<{
    message: GroupMessage;
    senderId: string;
    groupChatId: string;
  } | null> {
    const result = await this.prisma.groupMessage.findUnique({
      where: { id: messageId },
      include: {
        user: {
          select: {
            name: true,
            profileImage: true,
          },
        },
      },
    });

    if (!result) return null;

    return {
      message: this.mapToDomain(result),
      senderId: result.userId,
      groupChatId: result.groupChatId,
    };
  }

  async deleteGroupMessage(messageId: string): Promise<void> {
    await this.prisma.groupMessage.delete({
      where: { id: messageId },
    });
  }

  private mapToDomain(
    prismaMessage: PrismaGroupMessage & {
      user?: { name: string; profileImage: string | null };
    }
  ): GroupMessage | null {
    if (!prismaMessage) {
      return null;
    }

    const userData = prismaMessage.user
      ? {
          name: prismaMessage.user.name,
          imageUrl: prismaMessage.user.profileImage ?? undefined,
        }
      : undefined;

    return new GroupMessage(
      prismaMessage.userId,
      prismaMessage.groupChatId,
      prismaMessage.content,
      prismaMessage.imageUrl ?? undefined,
      userData,
      prismaMessage.id,
      prismaMessage.createdAt,
      prismaMessage.updatedAt
    );
  }
}
