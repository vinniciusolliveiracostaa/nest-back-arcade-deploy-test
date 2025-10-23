import { Injectable, Inject, ConflictException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { ItemRepository } from "../../domain/repositories/item.repository";
import { Item, ItemType } from "../../domain/entities/item.entity";
import { ITEM_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface CreateItemInput {
  name: string;
  type: ItemType;
  price: number;
  imageRef?: string;
}

export interface CreateItemOutput {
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
export class CreateItemUseCase
  implements UseCase<CreateItemInput, CreateItemOutput>
{
  constructor(
    @Inject(ITEM_REPOSITORY_TOKEN)
    private readonly itemRepository: ItemRepository
  ) {}

  async execute(input: CreateItemInput): Promise<CreateItemOutput> {
    const { name, type, price, imageRef } = input;

    // Check if item with same name already exists
    const existingItem = await this.itemRepository.findByName(name);
    if (existingItem) {
      throw new ConflictException(`Item with name '${name}' already exists`);
    }

    // Create new item
    const item = Item.create({
      name,
      type,
      price,
      imageRef,
    });
    const savedItem = await this.itemRepository.save(item);

    return {
      item: {
        id: savedItem.id,
        name: savedItem.name,
        type: savedItem.type,
        price: savedItem.price,
        imageRef: savedItem.imageRef,
        createdAt: savedItem.createdAt,
      },
      message: "Item created successfully",
    };
  }
}
