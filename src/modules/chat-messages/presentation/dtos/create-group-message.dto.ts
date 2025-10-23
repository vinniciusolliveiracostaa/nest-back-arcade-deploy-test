import { IsString, IsOptional } from "class-validator";

export class CreateGroupMessageDto {
  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}
