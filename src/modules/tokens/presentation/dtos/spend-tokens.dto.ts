import { IsNotEmpty, IsNumber, IsString, Min } from "class-validator";

export class SpendTokensDto {
  @IsNumber({}, { message: "Quantidade deve ser um número" })
  @Min(1, { message: "Quantidade deve ser maior que zero" })
  amount: number;

  @IsString({ message: "Razão deve ser uma string" })
  @IsNotEmpty({ message: "Razão é obrigatória" })
  reason: string;

  @IsString({ message: "Item ID deve ser uma string" })
  @IsNotEmpty({ message: "Item ID é obrigatório" })
  itemId: string;
}
