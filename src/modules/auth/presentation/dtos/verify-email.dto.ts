import { IsEmail, IsString, Length } from "class-validator";

export class VerifyEmailDto {
  @IsEmail({}, { message: "Email deve ter um formato válido" })
  email: string;

  @IsString({ message: "Código de verificação é obrigatório" })
  @Length(6, 6, { message: "Código de verificação deve ter 6 dígitos" })
  verificationCode: string;
}
