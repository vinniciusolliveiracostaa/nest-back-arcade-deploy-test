import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MinLength,
} from "class-validator";

export class ResetPasswordDto {
  @IsEmail({}, { message: "Email deve ter um formato válido" })
  @IsNotEmpty({ message: "Email é obrigatório" })
  email: string;

  @IsString({ message: "Código deve ser uma string" })
  @IsNotEmpty({ message: "Código é obrigatório" })
  @Length(6, 6, { message: "Código deve ter exatamente 6 caracteres" })
  code: string;

  @IsString({ message: "Nova senha deve ser uma string" })
  @IsNotEmpty({ message: "Nova senha é obrigatória" })
  @MinLength(8, { message: "Nova senha deve ter pelo menos 8 caracteres" })
  newPassword: string;
}
