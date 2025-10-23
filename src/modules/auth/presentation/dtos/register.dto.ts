import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  ValidateIf,
  ValidationArguments,
  Validate,
} from "class-validator";

function PasswordsMatch(property: string, validationOptions?: any) {
  return function (object: any, propertyName: string) {
    ValidateIf((o) => o[property] === o[propertyName], validationOptions)(
      object,
      propertyName
    );
  };
}

export class RegisterDto {
  @IsString({ message: "Nome é obrigatório" })
  @MinLength(2, { message: "Nome deve ter pelo menos 2 caracteres" })
  @MaxLength(100, { message: "Nome deve ter no máximo 100 caracteres" })
  name: string;

  @IsEmail({}, { message: "Email deve ter um formato válido" })
  email: string;

  @IsString({ message: "Senha é obrigatória" })
  @MinLength(6, { message: "Senha deve ter pelo menos 6 caracteres" })
  password: string;

  @IsString({ message: "Confirmação de senha é obrigatória" })
  @MinLength(6, {
    message: "Confirmação de senha deve ter pelo menos 6 caracteres",
  })
  confirmPassword: string;
}
