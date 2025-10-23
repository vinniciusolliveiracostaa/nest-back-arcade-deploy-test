import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from "class-validator";

export class SendToUsernameDto {
  @IsString({ message: "Username deve ser uma string" })
  @IsNotEmpty({ message: "Username é obrigatório" })
  username: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: "Mensagem não pode ter mais de 2000 caracteres" })
  content?: string;

  @IsOptional()
  @IsUrl({}, { message: "Image URL deve ser uma URL válida" })
  imageUrl?: string;
}
