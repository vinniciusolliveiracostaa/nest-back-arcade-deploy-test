import { IsOptional, IsString, IsBoolean, IsIn } from "class-validator";

export class UpdatePostDto {
  @IsOptional()
  @IsString({ message: "Título deve ser uma string" })
  title?: string;

  @IsOptional()
  @IsString({ message: "Conteúdo deve ser uma string" })
  body?: string;

  @IsOptional()
  @IsString({ message: "Cor do texto deve ser uma string" })
  textColor?: string;

  @IsOptional()
  @IsIn(["left", "center", "right"], {
    message: "Alinhamento deve ser 'left', 'center' ou 'right'",
  })
  textAlign?: "left" | "center" | "right";

  @IsOptional()
  @IsBoolean({ message: "isItalic deve ser um valor booleano" })
  isItalic?: boolean;
}
