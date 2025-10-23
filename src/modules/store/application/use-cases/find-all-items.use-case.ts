import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import {
  ItemRepository,
  PaginationOptions,
  PaginatedResult,
} from "../../domain/repositories/item.repository";
import { Item, ItemType } from "../../domain/entities/item.entity";
import { ITEM_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface FindAllItemsInput {
  type?: ItemType;
  page?: number;
  pageSize?: number;
  sortBy?: "name" | "price" | "createdAt";
  sortOrder?: "asc" | "desc";
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export interface FindAllItemsOutput {
  items: Item[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

@Injectable()
export class FindAllItemsUseCase
  implements UseCase<FindAllItemsInput, FindAllItemsOutput>
{
  constructor(
    @Inject(ITEM_REPOSITORY_TOKEN)
    private readonly itemRepository: ItemRepository
  ) {}

  async execute(input: FindAllItemsInput): Promise<FindAllItemsOutput> {
    const options: PaginationOptions = {
      page: Math.max(1, input.page || 1),
      pageSize: Math.min(50, Math.max(1, input.pageSize || 20)), // Entre 1 e 50
      sortBy: input.sortBy || "createdAt",
      sortOrder: input.sortOrder || "desc",
      minPrice: input.minPrice,
      maxPrice: input.maxPrice,
      search: input.search,
    };

    let result: PaginatedResult<Item>;

    if (input.type) {
      result = await this.itemRepository.findByTypePaginated(
        input.type,
        options
      );
    } else {
      result = await this.itemRepository.findAllPaginated(options);
    }

    return {
      items: result.items,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNext: result.hasNext,
      hasPrev: result.hasPrev,
    };
  }
}
