import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  Max,
} from "class-validator";
import { Type } from "class-transformer";

export class SearchQueryDto {
  @IsString()
  @IsNotEmpty({ message: "Query cannot be empty" })
  q: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number; // será usado para todos os tipos de resultados

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number; // página para paginação
}
