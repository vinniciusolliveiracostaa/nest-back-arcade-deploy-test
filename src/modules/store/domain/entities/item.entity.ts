import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { InvalidItemDataError } from "../errors/store.errors";

export enum ItemType {
  SKIN = "skin",
  WEAPON = "weapon",
  ACCESSORY = "accessory",
  BOOST = "boost",
}

export class Item extends BaseEntity {
  private static readonly MAX_NAME_LENGTH = 100;
  private static readonly MIN_NAME_LENGTH = 1;
  private static readonly FORBIDDEN_CHARS_REGEX = /[<>\"'&]/g;
  private static readonly URL_REGEX = /^https?:\/\/.+\..+/;

  constructor(
    public readonly name: string,
    public readonly type: ItemType,
    public readonly price: number,
    public readonly imageRef?: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);

    // Validações implementadas
    this.validateName(name);
    this.validateItemType(type);
    this.validatePrice(price);
    this.validateImageRef(imageRef);
  }

  private validateName(name: string): void {
    if (!name || name.trim() === "") {
      throw new InvalidItemDataError("name", name);
    }

    const trimmedName = name.trim();

    if (trimmedName.length < Item.MIN_NAME_LENGTH) {
      throw new InvalidItemDataError(
        "name",
        `Nome muito curto. Mínimo ${Item.MIN_NAME_LENGTH} caractere`
      );
    }

    if (trimmedName.length > Item.MAX_NAME_LENGTH) {
      throw new InvalidItemDataError(
        "name",
        `Nome muito longo. Máximo ${Item.MAX_NAME_LENGTH} caracteres`
      );
    }

    if (Item.FORBIDDEN_CHARS_REGEX.test(trimmedName)) {
      throw new InvalidItemDataError(
        "name",
        "Nome contém caracteres inválidos (< > \" ' &)"
      );
    }
  }

  private validateItemType(type: ItemType): void {
    if (!Object.values(ItemType).includes(type)) {
      throw new InvalidItemDataError(
        "type",
        `Tipo inválido. Tipos permitidos: ${Object.values(ItemType).join(", ")}`
      );
    }
  }

  private validatePrice(price: number): void {
    if (price < 0) {
      throw new InvalidItemDataError("price", price);
    }

    if (!Number.isInteger(price)) {
      throw new InvalidItemDataError(
        "price",
        "Preço deve ser um número inteiro"
      );
    }
  }

  private validateImageRef(imageRef?: string): void {
    if (imageRef && imageRef.trim() !== "") {
      const trimmedUrl = imageRef.trim();

      if (!Item.URL_REGEX.test(trimmedUrl)) {
        throw new InvalidItemDataError(
          "imageRef",
          "URL da imagem deve ser uma URL válida (http/https)"
        );
      }
    }
  }

  private sanitizeName(name: string): string {
    return name.trim().replace(Item.FORBIDDEN_CHARS_REGEX, "");
  }

  static create(data: {
    name: string;
    type: ItemType;
    price: number;
    imageRef?: string;
  }): Item {
    return new Item(data.name, data.type, data.price, data.imageRef);
  }

  static restore(
    id: string,
    name: string,
    type: ItemType,
    price: number,
    createdAt: Date,
    updatedAt?: Date,
    imageRef?: string
  ): Item {
    return new Item(name, type, price, imageRef, id, createdAt, updatedAt);
  }

  updateItem(data: { name?: string; price?: number; imageRef?: string }): Item {
    const updatedName = data.name ?? this.name;
    const updatedPrice = data.price ?? this.price;
    const updatedImageRef = data.imageRef ?? this.imageRef;

    // Validações para dados atualizados são feitas no constructor
    return new Item(
      updatedName,
      this.type, // tipo não pode ser alterado
      updatedPrice,
      updatedImageRef,
      this.id,
      this.createdAt,
      new Date()
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof Item && entity.id === this.id;
  }

  isSkinType(): boolean {
    return this.type === ItemType.SKIN;
  }

  isWeaponType(): boolean {
    return this.type === ItemType.WEAPON;
  }

  isAccessoryType(): boolean {
    return this.type === ItemType.ACCESSORY;
  }

  isBoostType(): boolean {
    return this.type === ItemType.BOOST;
  }

  canBePurchased(): boolean {
    return this.price > 0;
  }

  getDisplayPrice(): string {
    return `${this.price} tokens`;
  }

  getSanitizedName(): string {
    return this.sanitizeName(this.name);
  }
}
