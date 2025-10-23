import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserItemRepository } from "../../domain/repositories/user-item.repository";
import { USER_ITEM_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetUserItemsInput {
  userId: string;
}

export interface UserItemResponse {
  id: string;
  userId: string;
  itemId: string;
  createdAt: Date;
}

export type GetUserItemsOutput = UserItemResponse[];

@Injectable()
export class GetUserItemsUseCase
  implements UseCase<GetUserItemsInput, GetUserItemsOutput>
{
  constructor(
    @Inject(USER_ITEM_REPOSITORY_TOKEN)
    private readonly userItemRepository: UserItemRepository
  ) {}

  async execute(input: GetUserItemsInput): Promise<GetUserItemsOutput> {
    const userItems = await this.userItemRepository.findByUserId(input.userId);

    return userItems.map((userItem) => ({
      id: userItem.id,
      userId: userItem.userId,
      itemId: userItem.itemId,
      createdAt: userItem.createdAt,
    }));
  }
}
