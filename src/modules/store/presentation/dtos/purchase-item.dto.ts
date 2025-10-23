import { IsString, IsNotEmpty, IsUUID } from "class-validator";

export class PurchaseItemDto {
  @IsString({ message: "ID do item deve ser uma string" })
  @IsNotEmpty({ message: "ID do item é obrigatório" })
  @IsUUID("4", { message: "ID do item deve ser um UUID válido" })
  itemId: string;
}
