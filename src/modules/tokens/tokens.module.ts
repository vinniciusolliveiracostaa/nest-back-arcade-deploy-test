import { Module } from "@nestjs/common";

// Application Layer
import { PurchaseTokensUseCase } from "./application/use-cases/purchase-tokens.use-case";
import { GetTokenBalanceUseCase } from "./application/use-cases/get-token-balance.use-case";
import { SpendTokensUseCase } from "./application/use-cases/spend-tokens.use-case";
import { GetTransactionsUseCase } from "./application/use-cases/get-transactions.use-case";

// Infrastructure Layer
import { PrismaTransactionRepository } from "./infrastructure/repositories/prisma-transaction.repository";
import { PrismaUserTokenRepository } from "./infrastructure/repositories/prisma-user-token.repository";

// Presentation Layer
import { TokensController } from "./presentation/controllers/tokens.controller";

// Domain Tokens
import {
  TRANSACTION_REPOSITORY_TOKEN,
  USER_TOKEN_REPOSITORY_TOKEN,
} from "./domain/repositories/tokens";

// Shared Modules
import { PrismaModule } from "../../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [TokensController],
  providers: [
    // Use Cases
    PurchaseTokensUseCase,
    GetTokenBalanceUseCase,
    SpendTokensUseCase,
    GetTransactionsUseCase,

    // Repository Implementations
    {
      provide: TRANSACTION_REPOSITORY_TOKEN,
      useClass: PrismaTransactionRepository,
    },
    {
      provide: USER_TOKEN_REPOSITORY_TOKEN,
      useClass: PrismaUserTokenRepository,
    },
  ],
  exports: [
    // Use Cases for other modules
    PurchaseTokensUseCase,
    GetTokenBalanceUseCase,
    SpendTokensUseCase,
    GetTransactionsUseCase,
    TRANSACTION_REPOSITORY_TOKEN,
    USER_TOKEN_REPOSITORY_TOKEN,
  ],
})
export class TokensModule {}
