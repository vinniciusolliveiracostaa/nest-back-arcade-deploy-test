import { IsNotEmpty, IsString } from "class-validator";

export class DeleteAccountDto {
  @IsString({ message: "Senha atual deve ser uma string" })
  @IsNotEmpty({ message: "Senha atual é obrigatória" })
  currentPassword: string;

  @IsString({ message: "Texto de confirmação deve ser uma string" })
  @IsNotEmpty({ message: "Texto de confirmação é obrigatório" })
  confirmText: string;
}
