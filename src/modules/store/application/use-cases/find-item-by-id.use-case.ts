import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ItemRepository } from "../../domain/repositories/item.repository";
import { ITEM_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface FindItemByIdInput {
  id: string;
}

export interface FindItemByIdOutput {
  item: {
    id: string;
    name: string;
    type: string;
    price: number;
    imageRef?: string;
    createdAt: Date;
  };
}

@Injectable()
export class FindItemByIdUseCase
  implements UseCase<FindItemByIdInput, FindItemByIdOutput>
{
  constructor(
    @Inject(ITEM_REPOSITORY_TOKEN)
    private readonly itemRepository: ItemRepository
  ) {}

  async execute(input: FindItemByIdInput): Promise<FindItemByIdOutput> {
    const { id } = input;

    const item = await this.itemRepository.findById(id);

    if (!item) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }

    return {
      item: {
        id: item.id,
        name: item.name,
        type: item.type,
        price: item.price,
        imageRef: item.imageRef,
        createdAt: item.createdAt,
      },
    };
  }
}
