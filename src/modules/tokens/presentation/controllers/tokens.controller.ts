import { Controller, Post, Get, Body, Query, UseGuards } from "@nestjs/common";
import { PurchaseTokensUseCase } from "../../application/use-cases/purchase-tokens.use-case";
import { GetTokenBalanceUseCase } from "../../application/use-cases/get-token-balance.use-case";
import { SpendTokensUseCase } from "../../application/use-cases/spend-tokens.use-case";
import { GetTransactionsUseCase } from "../../application/use-cases/get-transactions.use-case";
import { PurchaseTokensDto } from "../dtos/purchase-tokens.dto";
import { SpendTokensDto } from "../dtos/spend-tokens.dto";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { CurrentUser } from "../../../../shared/decorators/current-user.decorator";

@Controller("tokens")
@UseGuards(JwtAuthGuard)
export class TokensController {
  constructor(
    private readonly purchaseTokensUseCase: PurchaseTokensUseCase,
    private readonly getTokenBalanceUseCase: GetTokenBalanceUseCase,
    private readonly spendTokensUseCase: SpendTokensUseCase,
    private readonly getTransactionsUseCase: GetTransactionsUseCase
  ) {}

  @Post("purchase")
  async purchaseTokens(
    @Body() purchaseTokensDto: PurchaseTokensDto,
    @CurrentUser("id") userId: string
  ) {
    return this.purchaseTokensUseCase.execute({
      userId,
      amount: purchaseTokensDto.amount,
    });
  }

  @Get("balance")
  async getBalance(@CurrentUser("id") userId: string) {
    return this.getTokenBalanceUseCase.execute({ userId });
  }

  @Post("spend")
  async spendTokens(
    @Body() spendTokensDto: SpendTokensDto,
    @CurrentUser("id") userId: string
  ) {
    return this.spendTokensUseCase.execute({
      userId,
      amount: spendTokensDto.amount,
      reason: spendTokensDto.reason,
      itemId: spendTokensDto.itemId,
    });
  }

  @Get("transactions")
  async getTransactions(
    @CurrentUser("id") userId: string,
    @Query("page") page: string = "1",
    @Query("pageSize") pageSize: string = "10"
  ) {
    return this.getTransactionsUseCase.execute({
      userId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }
}
