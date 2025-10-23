import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class JoinGroupChatRequestDto {
  @IsNotEmpty()
  @IsString()
  groupChatId: string;

  @IsOptional()
  @IsString()
  message?: string;
}
