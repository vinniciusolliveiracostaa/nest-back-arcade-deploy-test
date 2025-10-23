import { Inject, Injectable, BadRequestException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import {
  Transaction,
  TransactionType,
} from "../../domain/entities/transaction.entity";
import { TransactionRepository } from "../../domain/repositories/transaction.repository";
import { UserTokenRepository } from "../../domain/repositories/user-token.repository";
import {
  TRANSACTION_REPOSITORY_TOKEN,
  USER_TOKEN_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";
import crypto from "crypto"

export interface PurchaseTokensInput {
  userId: string;
  amount: number;
}

export interface PurchaseTokensOutput {
  transaction: {
    id: string;
    type: string;
    amount: number;
    createdAt: Date;
  };
  newBalance: number;
  message: string;
}

@Injectable()
export class PurchaseTokensUseCase
  implements UseCase<PurchaseTokensInput, PurchaseTokensOutput>
{
  constructor(
    @Inject(TRANSACTION_REPOSITORY_TOKEN)
    private readonly transactionRepository: TransactionRepository,
    @Inject(USER_TOKEN_REPOSITORY_TOKEN)
    private readonly userTokenRepository: UserTokenRepository
  ) {}

  async execute(input: PurchaseTokensInput): Promise<PurchaseTokensOutput> {
    const { userId, amount } = input;

    if (amount <= 0) {
      throw new BadRequestException("A quantidade deve ser positiva.");
    }

    // Create transaction
    const transaction = Transaction.create({
      userId: input.userId,
      amount: amount,
      type: TransactionType.EARN,
      description: `Compra de ${amount} tokens`,
      metadata: {
        purchaseId: crypto.randomUUID(),
        paymentMethod: "credit_card",
      },
    });
    const savedTransaction = await this.transactionRepository.save(transaction);

    // Update user's token balance
    const newBalance = await this.userTokenRepository.incrementUserTokens(
      userId,
      amount
    );

    return {
      transaction: {
        id: savedTransaction.id,
        type: savedTransaction.type,
        amount: savedTransaction.amount,
        createdAt: savedTransaction.createdAt,
      },
      newBalance,
      message: "Tokens purchased successfully",
    };
  }
}
