import { Module } from "@nestjs/common";

// Application Layer
import { FindAllItemsUseCase } from "./application/use-cases/find-all-items.use-case";
import { PurchaseItemUseCase } from "./application/use-cases/purchase-item.use-case";
import { GetUserItemsUseCase } from "./application/use-cases/get-user-items.use-case";
import { FindItemByIdUseCase } from "./application/use-cases/find-item-by-id.use-case";
import { CreateItemUseCase } from "./application/use-cases/create-item.use-case";
import { UpdateItemUseCase } from "./application/use-cases/update-item.use-case";
import { DeleteItemUseCase } from "./application/use-cases/delete-item.use-case";

// Infrastructure Layer
import { PrismaItemRepository } from "./infrastructure/repositories/prisma-item.repository";
import { PrismaUserItemRepository } from "./infrastructure/repositories/prisma-user-item.repository";

// Presentation Layer
import { StoreController } from "./presentation/controllers/store.controller";

// Domain Tokens
import {
  ITEM_REPOSITORY_TOKEN,
  USER_ITEM_REPOSITORY_TOKEN,
} from "./domain/repositories/tokens";

// Shared Modules
import { PrismaModule } from "../../prisma/prisma.module";
import { TokensModule } from "../tokens/tokens.module";

@Module({
  imports: [PrismaModule, TokensModule],
  controllers: [StoreController],
  providers: [
    // Use Cases
    FindAllItemsUseCase,
    PurchaseItemUseCase,
    GetUserItemsUseCase,
    FindItemByIdUseCase,
    CreateItemUseCase,
    UpdateItemUseCase,
    DeleteItemUseCase,

    // Repository Implementations
    {
      provide: ITEM_REPOSITORY_TOKEN,
      useClass: PrismaItemRepository,
    },
    {
      provide: USER_ITEM_REPOSITORY_TOKEN,
      useClass: PrismaUserItemRepository,
    },
  ],
  exports: [
    // Use Cases for other modules
    FindAllItemsUseCase,
    PurchaseItemUseCase,
    GetUserItemsUseCase,
    FindItemByIdUseCase,
    CreateItemUseCase,
    UpdateItemUseCase,
    DeleteItemUseCase,
    ITEM_REPOSITORY_TOKEN,
    USER_ITEM_REPOSITORY_TOKEN,
  ],
})
export class StoreModule {}
