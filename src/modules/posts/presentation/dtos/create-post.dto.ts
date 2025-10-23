import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsBoolean,
  MaxLength,
  IsEnum,
  IsUUID,
  ValidateIf,
  Matches,
  IsHexColor,
} from "class-validator";
import { Transform } from "class-transformer";
import { PostType } from "../../domain/enums/post-type.enum";
export interface VoteDto {
  postId: string;
  optionId: string;
}
export interface OptionDto {
  votes: number;
  name: string;
}
export interface PollDto {
  multi: boolean;
  options: OptionDto[];
}
export enum TextAlign {
  LEFT = "left",
  CENTER = "center",
  RIGHT = "right",
}

// Função para sanitizar HTML básico e prevenir XSS
function sanitizeHtml(value: string): string {
  if (!value) return value;

  return value
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;")
    .trim();
}

export class CreatePostDto {
  @IsOptional()
  @IsString({ message: "Título deve ser uma string" })
  @MaxLength(200, { message: "Título deve ter no máximo 200 caracteres" })
  @Transform(({ value }) => (value ? sanitizeHtml(value) : value))
  title?: string;

  @IsOptional()
  @IsString({ message: "Conteúdo deve ser uma string" })
  @MaxLength(2000, { message: "Conteúdo deve ter no máximo 2000 caracteres" })
  @Transform(({ value }) => (value ? sanitizeHtml(value) : value))
  body?: string;

  // Validação será feita no use case para garantir que pelo menos title OU body existe

  @IsOptional()
  @IsEnum(PostType, {
    message: "O tipo deve ser 'text', 'image', 'poll', 'video' ou 'undefined'",
  })
  postType?: PostType;

  @IsOptional()
  @IsString({ message: "Imagem deve ser uma string" })
  image?: string;

  @IsOptional()
  @IsUUID("4", { message: "ID da comunidade deve ser um UUID válido" })
  communityId?: string;

  @IsOptional()
  @IsHexColor({
    message: "Cor do texto deve ser um código hexadecimal válido (ex: #FF0000)",
  })
  textColor?: string;

  @IsOptional()
  @IsEnum(TextAlign, {
    message: "Alinhamento do texto deve ser 'left', 'center' ou 'right'",
  })
  textAlign?: TextAlign;

  @IsOptional()
  @IsBoolean({ message: "isItalic deve ser um valor booleano (true/false)" })
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.toLowerCase() === "true";
    }
    return value;
  })
  isItalic?: boolean;
  @IsOptional()
  poll?: PollDto;
}
