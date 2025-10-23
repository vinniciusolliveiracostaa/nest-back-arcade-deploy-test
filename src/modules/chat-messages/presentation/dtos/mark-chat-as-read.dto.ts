import { IsUUID } from "class-validator";

export class MarkAsReadDto {
  @IsUUID("4", { message: "ID do usuário deve ser um UUID válido" })
  otherUserId: string;
}
