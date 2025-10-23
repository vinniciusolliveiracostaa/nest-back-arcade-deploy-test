import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ItemRepository } from "../../domain/repositories/item.repository";
import { ITEM_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface DeleteItemInput {
  id: string;
}

export interface DeleteItemOutput {
  message: string;
}

@Injectable()
export class DeleteItemUseCase
  implements UseCase<DeleteItemInput, DeleteItemOutput>
{
  constructor(
    @Inject(ITEM_REPOSITORY_TOKEN)
    private readonly itemRepository: ItemRepository
  ) {}

  async execute(input: DeleteItemInput): Promise<DeleteItemOutput> {
    const { id } = input;

    // Check if item exists
    const existingItem = await this.itemRepository.findById(id);
    if (!existingItem) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }

    // Delete the item
    await this.itemRepository.delete(id);

    return {
      message: `Item '${existingItem.name}' deleted successfully`,
    };
  }
}
