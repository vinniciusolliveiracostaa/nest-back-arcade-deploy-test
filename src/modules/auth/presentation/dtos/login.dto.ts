import { IsEmail, IsString, MinLength } from "class-validator";
import { Transform } from "class-transformer";

export class LoginDto {
  // ✅ Trim automático implementado
  @IsEmail({}, { message: "Email deve ter um formato válido" })
  @Transform(({ value }) => value?.trim().toLowerCase())
  email: string;

  @IsString({ message: "Senha é obrigatória" })
  @MinLength(6, { message: "Senha deve ter pelo menos 6 caracteres" })
  @Transform(({ value }) => value?.trim())
  password: string;

  // Note: Rate limiting deve ser implementado no controller/guard level, não no DTO
  // O DTO é apenas para validação de estrutura dos dados
}
