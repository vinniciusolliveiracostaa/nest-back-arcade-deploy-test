import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
} from "class-validator";

export class CreateGroupCommunityDto {
  @IsString({ message: "Name deve ser uma string" })
  @IsNotEmpty({ message: "Name é obrigatório" })
  name: string;

  @IsString({ message: "Description deve ser uma string" })
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;

  @IsArray({ message: "invitedUserIds deve ser um array" })
  @IsString({ each: true, message: "Cada invitedUserId deve ser uma string" })
  @IsNotEmpty({ each: true, message: "Cada invitedUserId é obrigatório" })
  invitedUserIds: string[];

  @IsString({ message: "Community ID deve ser uma string" })
  @IsUUID("all", { message: "Community ID deve ser um UUID válido" })
  @IsNotEmpty({ message: "Community ID é obrigatório" })
  communityId: string;

  @IsOptional()
  @IsUrl({}, { message: "Image URL deve ser uma URL válida" })
  imageUrl?: string;
}
