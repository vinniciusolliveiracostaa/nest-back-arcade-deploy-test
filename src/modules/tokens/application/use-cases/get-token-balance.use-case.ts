import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserTokenRepository } from "../../domain/repositories/user-token.repository";
import { USER_TOKEN_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetTokenBalanceInput {
  userId: string;
}

export interface GetTokenBalanceOutput {
  balance: number;
}

@Injectable()
export class GetTokenBalanceUseCase
  implements UseCase<GetTokenBalanceInput, GetTokenBalanceOutput>
{
  constructor(
    @Inject(USER_TOKEN_REPOSITORY_TOKEN)
    private readonly userTokenRepository: UserTokenRepository
  ) {}

  async execute(input: GetTokenBalanceInput): Promise<GetTokenBalanceOutput> {
    const balance = await this.userTokenRepository.getUserTokenBalance(
      input.userId
    );

    return { balance };
  }
}
