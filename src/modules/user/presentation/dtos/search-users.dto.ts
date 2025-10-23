import { IsString, IsOptional, IsNumber, Min, Max } from "class-validator";
import { Transform } from "class-transformer";

export class SearchUsersDto {
  @IsString({ message: "Nome é obrigatório para a busca" })
  name: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber({}, { message: "Limite deve ser um número" })
  @Min(1, { message: "Limite deve ser pelo menos 1" })
  @Max(50, { message: "Limite deve ser no máximo 50" })
  limit?: number;
}
