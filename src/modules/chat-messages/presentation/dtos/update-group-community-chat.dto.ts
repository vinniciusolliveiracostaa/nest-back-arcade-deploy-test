import { PartialType } from "@nestjs/mapped-types";
import { CreateGroupChatDto } from "./create-group-chat.dto";

export class UpdateGroupCommunityChatDto extends PartialType(
  CreateGroupChatDto
) {}
