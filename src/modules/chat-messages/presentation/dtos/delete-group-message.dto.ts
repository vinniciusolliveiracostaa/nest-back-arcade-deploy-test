import { IsNotEmpty, IsString, IsUUID } from "class-validator";

export class DeleteGroupMessageDto {
  @IsUUID()
  @IsNotEmpty()
  messageId: string;
}