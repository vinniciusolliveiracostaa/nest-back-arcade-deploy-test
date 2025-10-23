import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsOptional,
  IsUrl,
  Min,
  MaxLength,
} from "class-validator";
import { ItemType } from "../../domain/entities/item.entity";

export class CreateItemDto {
  @IsString({ message: "Nome deve ser uma string" })
  @IsNotEmpty({ message: "Nome é obrigatório" })
  @MaxLength(100, { message: "Nome não pode exceder 100 caracteres" })
  name: string;

  @IsEnum(ItemType, {
    message: "Tipo deve ser FRAME ou EMOJI",
  })
  type: ItemType;

  @IsNumber({}, { message: "Preço deve ser um número" })
  @Min(0, { message: "Preço não pode ser negativo" })
  price: number;

  @IsOptional()
  @IsString({ message: "Referência da imagem deve ser uma string" })
  @IsUrl({}, { message: "Referência da imagem deve ser uma URL válida" })
  imageRef?: string;
}
