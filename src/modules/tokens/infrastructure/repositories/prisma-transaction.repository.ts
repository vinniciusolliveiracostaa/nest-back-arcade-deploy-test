import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
import {
  Transaction,
  TransactionType,
} from "../../domain/entities/transaction.entity";
import { TransactionRepository } from "../../domain/repositories/transaction.repository";

@Injectable()
export class PrismaTransactionRepository implements TransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(transaction: Transaction): Promise<Transaction> {
    const savedTransaction = await this.prisma.transaction.create({
      data: {
        id: transaction.id,
        userId: transaction.userId,
        type: transaction.type,
        amount: transaction.amount,
      },
    });

    return Transaction.restore(
      savedTransaction.id,
      savedTransaction.userId,
      savedTransaction.amount,
      savedTransaction.type as TransactionType,
      "Transaction",
      savedTransaction.createdAt
    );
  }

  async findById(id: string): Promise<Transaction | null> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
    });

    if (!transaction) return null;

    return Transaction.restore(
      transaction.id,
      transaction.userId,
      transaction.amount,
      transaction.type as any,
      "Transaction",
      transaction.createdAt
    );
  }

  async findByUserId(userId: string): Promise<Transaction[]> {
    const transactions = await this.prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return transactions.map((transaction) =>
      Transaction.restore(
        transaction.id,
        transaction.userId,
        transaction.amount,
        transaction.type as any,
        "Transaction",
        transaction.createdAt
      )
    );
  }

  async findByUserIdPaginated(
    userId: string,
    page: number,
    pageSize: number
  ): Promise<Transaction[]> {
    const skip = (page - 1) * pageSize;

    const transactions = await this.prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    });

    return transactions.map((transaction) =>
      Transaction.restore(
        transaction.id,
        transaction.userId,
        transaction.amount,
        transaction.type as TransactionType,
        "Transaction",
        transaction.createdAt
      )
    );
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.transaction.count({
      where: { userId },
    });
  }

  async getTotalPurchasesByUserId(userId: string): Promise<number> {
    const result = await this.prisma.transaction.aggregate({
      where: {
        userId,
        type: "purchase",
      },
      _sum: {
        amount: true,
      },
    });

    return result._sum.amount || 0;
  }

  async getTotalSpendsByUserId(userId: string): Promise<number> {
    const result = await this.prisma.transaction.aggregate({
      where: {
        userId,
        type: "spend",
      },
      _sum: {
        amount: true,
      },
    });

    return result._sum.amount || 0;
  }

  async findByTypeAndUserId(
    type: string,
    userId: string
  ): Promise<Transaction[]> {
    const transactions = await this.prisma.transaction.findMany({
      where: { type, userId },
      orderBy: { createdAt: "desc" },
    });

    return transactions.map((transaction) =>
      Transaction.restore(
        transaction.id,
        transaction.userId,
        transaction.amount,
        transaction.type as any,
        "Transaction",
        transaction.createdAt
      )
    );
  }

  async getTransactionHistory(
    userId: string,
    limit?: number
  ): Promise<Transaction[]> {
    const transactions = await this.prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return transactions.map((transaction) =>
      Transaction.restore(
        transaction.id,
        transaction.userId,
        transaction.amount,
        transaction.type as any,
        "Transaction",
        transaction.createdAt
      )
    );
  }
}
