import { IsNotEmpty, IsString, IsEnum } from 'class-validator';
import { CommunityRole } from '@prisma/client';

export class AddGroupChatMemberDto {
  @IsNotEmpty()
  @IsString()
  userId: string;

  @IsEnum(CommunityRole)
  role: CommunityRole = CommunityRole.MEMBER;
}
