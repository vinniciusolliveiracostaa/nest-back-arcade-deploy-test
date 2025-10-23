import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ItemRepository } from "../../domain/repositories/item.repository";
import { ITEM_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface UpdateItemInput {
  id: string;
  name?: string;
  price?: number;
  imageRef?: string;
}

export interface UpdateItemOutput {
  item: {
    id: string;
    name: string;
    type: string;
    price: number;
    imageRef?: string;
    createdAt: Date;
  };
  message: string;
}

@Injectable()
export class UpdateItemUseCase
  implements UseCase<UpdateItemInput, UpdateItemOutput>
{
  constructor(
    @Inject(ITEM_REPOSITORY_TOKEN)
    private readonly itemRepository: ItemRepository
  ) {}

  async execute(input: UpdateItemInput): Promise<UpdateItemOutput> {
    const { id, name, price, imageRef } = input;

    // Check if item exists
    const existingItem = await this.itemRepository.findById(id);
    if (!existingItem) {
      throw new NotFoundException(`Item with ID ${id} not found`);
    }

    // Check if new name conflicts with existing item
    if (name && name !== existingItem.name) {
      const itemWithSameName = await this.itemRepository.findByName(name);
      if (itemWithSameName) {
        throw new ConflictException(`Item with name '${name}' already exists`);
      }
    }

    // Update the item using the new API
    const updatedItem = existingItem.updateItem({
      name,
      price,
      imageRef,
    });

    const savedItem = await this.itemRepository.update(updatedItem);

    return {
      item: {
        id: savedItem.id,
        name: savedItem.name,
        type: savedItem.type,
        price: savedItem.price,
        imageRef: savedItem.imageRef,
        createdAt: savedItem.createdAt,
      },
      message: "Item updated successfully",
    };
  }
}
