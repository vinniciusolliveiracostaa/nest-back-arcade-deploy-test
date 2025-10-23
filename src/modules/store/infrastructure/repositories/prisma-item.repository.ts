import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import { Item, ItemType } from "../../domain/entities/item.entity";
import {
  ItemRepository,
  PaginatedResult,
  PaginationOptions,
} from "../../domain/repositories/item.repository";

@Injectable()
export class PrismaItemRepository implements ItemRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(item: Item): Promise<Item> {
    const savedItem = await this.prisma.item.create({
      data: {
        id: item.id,
        name: item.name,
        type: item.type,
        price: item.price,
        imageRef: item.imageRef,
      },
    });

    return Item.restore(
      savedItem.id,
      savedItem.name,
      savedItem.type as ItemType,
      savedItem.price,
      savedItem.createdAt,
      undefined,
      savedItem.imageRef || undefined
    );
  }

  async findById(id: string): Promise<Item | null> {
    const item = await this.prisma.item.findUnique({
      where: { id },
    });

    if (!item) {
      return null;
    }

    return Item.restore(
      item.id,
      item.name,
      item.type as ItemType,
      item.price,
      item.createdAt,
      undefined,
      item.imageRef || undefined
    );
  }

  async findAll(): Promise<Item[]> {
    const items = await this.prisma.item.findMany({
      orderBy: { createdAt: "desc" },
    });

    return items.map((item) =>
      Item.restore(
        item.id,
        item.name,
        item.type as ItemType,
        item.price,
        item.createdAt,
        undefined,
        item.imageRef || undefined
      )
    );
  }

  async findByType(type: ItemType): Promise<Item[]> {
    const items = await this.prisma.item.findMany({
      where: { type },
      orderBy: { createdAt: "desc" },
    });

    return items.map((item) =>
      Item.restore(
        item.id,
        item.name,
        item.type as ItemType,
        item.price,
        item.createdAt,
        undefined,
        item.imageRef || undefined
      )
    );
  }

  async findByName(name: string): Promise<Item | null> {
    const item = await this.prisma.item.findUnique({
      where: { name },
    });

    if (!item) {
      return null;
    }

    return Item.restore(
      item.id,
      item.name,
      item.type as ItemType,
      item.price,
      item.createdAt,
      undefined,
      item.imageRef || undefined
    );
  }

  async update(item: Item): Promise<Item> {
    const updatedItem = await this.prisma.item.update({
      where: { id: item.id },
      data: {
        name: item.name,
        type: item.type,
        price: item.price,
        imageRef: item.imageRef,
      },
    });

    return Item.restore(
      updatedItem.id,
      updatedItem.name,
      updatedItem.type as ItemType,
      updatedItem.price,
      updatedItem.createdAt,
      undefined,
      updatedItem.imageRef || undefined
    );
  }

  async delete(id: string): Promise<void> {
    await this.prisma.item.delete({
      where: { id },
    });
  }

  async existsById(id: string): Promise<boolean> {
    const item = await this.prisma.item.findUnique({
      where: { id },
      select: { id: true },
    });
    return !!item;
  }

  async existsByName(name: string): Promise<boolean> {
    const item = await this.prisma.item.findUnique({
      where: { name },
      select: { id: true },
    });
    return !!item;
  }

  async count(): Promise<number> {
    return this.prisma.item.count();
  }

  async countByType(type: ItemType): Promise<number> {
    return this.prisma.item.count({
      where: { type },
    });
  }

  async findAllPaginated(
    options: PaginationOptions
  ): Promise<PaginatedResult<Item>> {
    const {
      page = 1,
      pageSize = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
      minPrice,
      maxPrice,
      search,
    } = options;

    const where: any = {};
    if (minPrice !== undefined) {
      where.price = { ...where.price, gte: minPrice };
    }
    if (maxPrice !== undefined) {
      where.price = { ...where.price, lte: maxPrice };
    }
    if (search) {
      where.name = {
        contains: search,
        mode: "insensitive",
      };
    }

    const total = await this.prisma.item.count({ where });
    const totalPages = Math.ceil(total / pageSize);

    const items = await this.prisma.item.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        [sortBy]: sortOrder,
      },
    });

    const mappedItems = items.map((item) =>
      Item.restore(
        item.id,
        item.name,
        item.type as ItemType,
        item.price,
        item.createdAt,
        undefined,
        item.imageRef || undefined
      )
    );

    return {
      items: mappedItems,
      total,
      page,
      pageSize,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  async findByTypePaginated(
    type: ItemType,
    options: PaginationOptions
  ): Promise<PaginatedResult<Item>> {
    const {
      page = 1,
      pageSize = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
      minPrice,
      maxPrice,
      search,
    } = options;

    const where: any = { type };
    if (minPrice !== undefined) {
      where.price = { ...where.price, gte: minPrice };
    }
    if (maxPrice !== undefined) {
      where.price = { ...where.price, lte: maxPrice };
    }
    if (search) {
      where.name = {
        contains: search,
        mode: "insensitive",
      };
    }

    const total = await this.prisma.item.count({ where });
    const totalPages = Math.ceil(total / pageSize);

    const items = await this.prisma.item.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        [sortBy]: sortOrder,
      },
    });

    const mappedItems = items.map((item) =>
      Item.restore(
        item.id,
        item.name,
        item.type as ItemType,
        item.price,
        item.createdAt,
        undefined,
        item.imageRef || undefined
      )
    );

    return {
      items: mappedItems,
      total,
      page,
      pageSize,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }
}
