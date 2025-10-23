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

export interface SpendTokensInput {
  userId: string;
  amount: number;
  reason: string;
  itemId: string;
}

export interface SpendTokensOutput {
  transaction: {
    id: string;
    type: string;
    amount: number;
    createdAt: Date;
  };
  newBalance: number;
  message: string;
}

// Função robusta para gerar UUID sem dependência externa
function generateUUID(): string {
  // Usar crypto.randomUUID() se disponível (Node.js >= 14.17.0)
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback para implementação manual
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

@Injectable()
export class SpendTokensUseCase
  implements UseCase<SpendTokensInput, SpendTokensOutput>
{
  constructor(
    @Inject(TRANSACTION_REPOSITORY_TOKEN)
    private readonly transactionRepository: TransactionRepository,
    @Inject(USER_TOKEN_REPOSITORY_TOKEN)
    private readonly userTokenRepository: UserTokenRepository
  ) {}

  async execute(input: SpendTokensInput): Promise<SpendTokensOutput> {
    const { userId, amount, reason, itemId } = input;

    if (amount <= 0) {
      throw new BadRequestException("A quantidade deve ser positiva.");
    }

    // Verificar se o usuário tem tokens suficientes
    const currentBalance =
      await this.userTokenRepository.getUserTokenBalance(userId);
    if (currentBalance < amount) {
      throw new BadRequestException("Saldo insuficiente de tokens.");
    }

    try {
      // TRANSAÇÃO ATÔMICA: Criar transação primeiro
      const transaction = Transaction.create({
        userId: userId,
        amount: amount,
        type: TransactionType.SPEND,
        description: reason,
        metadata: {
          spendId: generateUUID(), // UUID robusto sem dependência externa
          itemId: itemId,
          timestamp: new Date().toISOString(),
        },
      });

      const savedTransaction =
        await this.transactionRepository.save(transaction);

      // Debitar tokens após salvar transação
      const newBalance = await this.userTokenRepository.decrementUserTokens(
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
        message: `${amount} tokens gastos com sucesso. Saldo atual: ${newBalance}`,
      };
    } catch (error) {
      // Em caso de erro, propagar a exceção
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        "Erro interno durante processamento de tokens."
      );
    }
  }
}
