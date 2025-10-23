import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { UserItem } from "../../domain/entities/user-item.entity";
import { UserItemRepository } from "../../domain/repositories/user-item.repository";

@Injectable()
export class PrismaUserItemRepository implements UserItemRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(userItem: UserItem): Promise<UserItem> {
    const savedUserItem = await this.prisma.userItem.create({
      data: {
        id: userItem.id,
        userId: userItem.userId,
        itemId: userItem.itemId,
      },
    });

    return UserItem.restore(
      savedUserItem.id,
      savedUserItem.userId,
      savedUserItem.itemId,
      savedUserItem.createdAt
    );
  }

  async findById(id: string): Promise<UserItem | null> {
    const userItem = await this.prisma.userItem.findUnique({
      where: { id },
    });

    if (!userItem) {
      return null;
    }

    return UserItem.restore(
      userItem.id,
      userItem.userId,
      userItem.itemId,
      userItem.createdAt
    );
  }

  async findByUserId(userId: string): Promise<UserItem[]> {
    const userItems = await this.prisma.userItem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return userItems.map((userItem) =>
      UserItem.restore(
        userItem.id,
        userItem.userId,
        userItem.itemId,
        userItem.createdAt
      )
    );
  }

  async findByItemId(itemId: string): Promise<UserItem[]> {
    const userItems = await this.prisma.userItem.findMany({
      where: { itemId },
      orderBy: { createdAt: "desc" },
    });

    return userItems.map((userItem) =>
      UserItem.restore(
        userItem.id,
        userItem.userId,
        userItem.itemId,
        userItem.createdAt
      )
    );
  }

  async findByUserAndItem(
    userId: string,
    itemId: string
  ): Promise<UserItem | null> {
    const userItem = await this.prisma.userItem.findFirst({
      where: {
        userId,
        itemId,
      },
    });

    if (!userItem) {
      return null;
    }

    return UserItem.restore(
      userItem.id,
      userItem.userId,
      userItem.itemId,
      userItem.createdAt
    );
  }

  async delete(id: string): Promise<void> {
    await this.prisma.userItem.delete({
      where: { id },
    });
  }

  async deleteByUserAndItem(userId: string, itemId: string): Promise<void> {
    await this.prisma.userItem.deleteMany({
      where: {
        userId,
        itemId,
      },
    });
  }

  async existsByUserAndItem(userId: string, itemId: string): Promise<boolean> {
    const userItem = await this.prisma.userItem.findFirst({
      where: {
        userId,
        itemId,
      },
      select: { id: true },
    });

    return !!userItem;
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.userItem.count({
      where: { userId },
    });
  }

  async countByItemId(itemId: string): Promise<number> {
    return this.prisma.userItem.count({
      where: { itemId },
    });
  }
}
