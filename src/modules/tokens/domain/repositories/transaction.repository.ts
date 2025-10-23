import { Transaction } from "../entities/transaction.entity";

export interface TransactionRepository {
  save(transaction: Transaction): Promise<Transaction>;
  findById(id: string): Promise<Transaction | null>;
  findByUserId(userId: string): Promise<Transaction[]>;
  findByUserIdPaginated(
    userId: string,
    page: number,
    pageSize: number
  ): Promise<Transaction[]>;
  countByUserId(userId: string): Promise<number>;
  getTotalPurchasesByUserId(userId: string): Promise<number>;
  getTotalSpendsByUserId(userId: string): Promise<number>;
}
