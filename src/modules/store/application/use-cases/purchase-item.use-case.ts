import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { Item } from "../../domain/entities/item.entity";
import { UserItem } from "../../domain/entities/user-item.entity";
import { ItemRepository } from "../../domain/repositories/item.repository";
import { UserItemRepository } from "../../domain/repositories/user-item.repository";
import { UserTokenRepository } from "../../../tokens/domain/repositories/user-token.repository";
import { SpendTokensUseCase } from "../../../tokens/application/use-cases/spend-tokens.use-case";
import {
  ITEM_REPOSITORY_TOKEN,
  USER_ITEM_REPOSITORY_TOKEN,
} from "../../domain/repositories/tokens";
import { USER_TOKEN_REPOSITORY_TOKEN } from "../../../tokens/domain/repositories/tokens";

export interface PurchaseItemInput {
  userId: string;
  itemId: string;
}

export interface PurchaseItemOutput {
  userItem: {
    id: string;
    userId: string;
    itemId: string;
    createdAt: Date;
  };
  item: {
    id: string;
    name: string;
    type: string;
    price: number;
  };
  transaction: {
    id: string;
    newBalance: number;
  };
  message: string;
}

@Injectable()
export class PurchaseItemUseCase
  implements UseCase<PurchaseItemInput, PurchaseItemOutput>
{
  constructor(
    @Inject(ITEM_REPOSITORY_TOKEN)
    private readonly itemRepository: ItemRepository,
    @Inject(USER_ITEM_REPOSITORY_TOKEN)
    private readonly userItemRepository: UserItemRepository,
    @Inject(USER_TOKEN_REPOSITORY_TOKEN)
    private readonly userTokenRepository: UserTokenRepository,
    private readonly spendTokensUseCase: SpendTokensUseCase
  ) {}

  async execute(input: PurchaseItemInput): Promise<PurchaseItemOutput> {
    const { userId, itemId } = input;

    // Verificar se o item existe
    const item = await this.itemRepository.findById(itemId);
    if (!item) {
      throw new NotFoundException(`Item with ID ${itemId} not found`);
    }

    // Verificar se o item pode ser comprado
    if (!item.canBePurchased()) {
      throw new BadRequestException("Item cannot be purchased");
    }

    // Verificar se o usuário já possui este item
    const existingUserItem = await this.userItemRepository.existsByUserAndItem(
      userId,
      itemId
    );
    if (existingUserItem) {
      throw new ConflictException("User already owns this item");
    }

    // CRÍTICO: Verificar se usuário tem tokens suficientes ANTES da compra
    const currentBalance =
      await this.userTokenRepository.getUserTokenBalance(userId);
    if (currentBalance < item.price) {
      throw new BadRequestException(
        `Insufficient tokens. Required: ${item.price}, Available: ${currentBalance}`
      );
    }

    try {
      // TRANSAÇÃO ATÔMICA: Debitar tokens primeiro
      const spendResult = await this.spendTokensUseCase.execute({
        userId,
        amount: item.price,
        reason: `Purchase of item: ${item.name}`,
        itemId: item.id,
      });

      // Criar o item do usuário após sucesso no débito
      const userItem = UserItem.create({ userId, itemId });
      const savedUserItem = await this.userItemRepository.save(userItem);

      return {
        userItem: {
          id: savedUserItem.id,
          userId: savedUserItem.userId,
          itemId: savedUserItem.itemId,
          createdAt: savedUserItem.createdAt,
        },
        item: {
          id: item.id,
          name: item.name,
          type: item.type,
          price: item.price,
        },
        transaction: {
          id: spendResult.transaction.id,
          newBalance: spendResult.newBalance,
        },
        message: `Item "${item.name}" purchased successfully for ${item.price} tokens. New balance: ${spendResult.newBalance}`,
      };
    } catch (error) {
      // Em caso de erro na transação, não criar o item
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException("Failed to complete purchase transaction");
    }
  }
}
