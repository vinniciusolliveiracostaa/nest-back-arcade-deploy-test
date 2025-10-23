import {
  IsString,
  IsOptional,
  IsNumber,
  IsUrl,
  Min,
  MaxLength,
} from "class-validator";

export class UpdateItemDto {
  @IsOptional()
  @IsString({ message: "Nome deve ser uma string" })
  @MaxLength(100, { message: "Nome não pode exceder 100 caracteres" })
  name?: string;

  @IsOptional()
  @IsNumber({}, { message: "Preço deve ser um número" })
  @Min(0, { message: "Preço não pode ser negativo" })
  price?: number;

  @IsOptional()
  @IsString({ message: "Referência da imagem deve ser uma string" })
  @IsUrl({}, { message: "Referência da imagem deve ser uma URL válida" })
  imageRef?: string;
}
