import { IsOptional, IsString, IsEmail, MaxLength } from "class-validator";

export class UpdateProfileDto {
  @IsOptional()
  @IsString({ message: "Nome deve ser um texto" })
  @MaxLength(100, { message: "Nome deve ter no máximo 100 caracteres" })
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: "Email deve ter um formato válido" })
  email?: string;

  @IsOptional()
  @IsString({ message: "Descrição deve ser um texto" })
  @MaxLength(500, { message: "Descrição deve ter no máximo 500 caracteres" })
  description?: string;
}
