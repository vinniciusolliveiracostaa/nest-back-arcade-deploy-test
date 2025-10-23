import { IsNumber, IsOptional, IsString, Min } from "class-validator";

export class PurchaseTokensDto {
  @IsNumber({}, { message: "Quantidade deve ser um número" })
  @Min(1, { message: "Quantidade deve ser maior que zero" })
  amount: number;

  @IsString({ message: "Método de pagamento deve ser uma string" })
  @IsOptional()
  paymentMethod?: string;

  @IsString({ message: "ID da transação externa deve ser uma string" })
  @IsOptional()
  externalTransactionId?: string;
}
