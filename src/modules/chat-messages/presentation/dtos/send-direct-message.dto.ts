import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  IsUUID,
} from "class-validator";

export class SendDirectMessageDto {
  @IsString({ message: "Receiver ID deve ser uma string" })
  @IsNotEmpty({ message: "Receiver ID é obrigatório" })
  @IsUUID("all", { message: "Receiver ID deve ser um UUID válido" })
  receiverId: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: "Mensagem não pode ter mais de 2000 caracteres" })
  content?: string;

  @IsOptional()
  @IsUrl({}, { message: "Image URL deve ser uma URL válida" })
  imageUrl?: string;
}