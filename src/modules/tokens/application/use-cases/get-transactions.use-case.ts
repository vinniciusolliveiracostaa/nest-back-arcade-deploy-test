import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { TransactionRepository } from "../../domain/repositories/transaction.repository";
import { TRANSACTION_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetTransactionsInput {
  userId: string;
  page?: number;
  pageSize?: number;
}

export interface TransactionData {
  id: string;
  userId: string;
  type: string;
  amount: number;
  createdAt: Date;
}

export interface GetTransactionsOutput {
  transactions: TransactionData[];
  total: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
}

@Injectable()
export class GetTransactionsUseCase
  implements UseCase<GetTransactionsInput, GetTransactionsOutput>
{
  constructor(
    @Inject(TRANSACTION_REPOSITORY_TOKEN)
    private readonly transactionRepository: TransactionRepository
  ) {}

  async execute(input: GetTransactionsInput): Promise<GetTransactionsOutput> {
    const { userId, page, pageSize } = input;

    // If pagination is provided, use paginated method
    if (page && pageSize) {
      const [transactions, total] = await Promise.all([
        this.transactionRepository.findByUserIdPaginated(
          userId,
          page,
          pageSize
        ),
        this.transactionRepository.countByUserId(userId),
      ]);

      const totalPages = Math.ceil(total / pageSize);

      return {
        transactions: transactions.map((transaction) => ({
          id: transaction.id,
          userId: transaction.userId,
          type: transaction.type,
          amount: transaction.amount,
          createdAt: transaction.createdAt,
        })),
        total,
        page,
        pageSize,
        totalPages,
      };
    }

    // If no pagination, return all transactions
    const [transactions, total] = await Promise.all([
      this.transactionRepository.findByUserId(userId),
      this.transactionRepository.countByUserId(userId),
    ]);

    return {
      transactions: transactions.map((transaction) => ({
        id: transaction.id,
        userId: transaction.userId,
        type: transaction.type,
        amount: transaction.amount,
        createdAt: transaction.createdAt,
      })),
      total,
    };
  }
}
