import { UserItem } from "../entities/user-item.entity";

export interface UserItemRepository {
  save(userItem: UserItem): Promise<UserItem>;
  findById(id: string): Promise<UserItem | null>;
  findByUserId(userId: string): Promise<UserItem[]>;
  findByItemId(itemId: string): Promise<UserItem[]>;
  findByUserAndItem(userId: string, itemId: string): Promise<UserItem | null>;
  delete(id: string): Promise<void>;
  deleteByUserAndItem(userId: string, itemId: string): Promise<void>;
  existsByUserAndItem(userId: string, itemId: string): Promise<boolean>;
  countByUserId(userId: string): Promise<number>;
  countByItemId(itemId: string): Promise<number>;
}
