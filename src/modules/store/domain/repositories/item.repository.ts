import { Item, ItemType } from "../entities/item.entity";

export interface PaginationOptions {
  page?: number;
  pageSize?: number;
  sortBy?: "name" | "price" | "createdAt";
  sortOrder?: "asc" | "desc";
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ItemRepository {
  save(item: Item): Promise<Item>;
  findById(id: string): Promise<Item | null>;
  findByName(name: string): Promise<Item | null>;
  findByType(type: ItemType): Promise<Item[]>;
  findAll(): Promise<Item[]>;
  findAllPaginated(options: PaginationOptions): Promise<PaginatedResult<Item>>;
  findByTypePaginated(
    type: ItemType,
    options: PaginationOptions
  ): Promise<PaginatedResult<Item>>;
  update(item: Item): Promise<Item>;
  delete(id: string): Promise<void>;
  countByType(type: ItemType): Promise<number>;
  count(): Promise<number>;
}
