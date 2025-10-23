import { Injectable, Inject } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GROUP_CHAT_MEMBER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetGroupChatMembersInput {
  groupChatId: string;
}

export interface GroupChatMemberData {
  id: string;
  name: string;
  imageUrl?: string;
  userId: string;
  groupChatId: string;
  role: string;
  joinedAt: Date;
}

export interface GetGroupChatMembersOutput {
  members: GroupChatMemberData[];
  count: number;
}

@Injectable()
export class GetGroupChatMembersUseCase
  implements UseCase<GetGroupChatMembersInput, GetGroupChatMembersOutput>
{
  constructor(
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(
    input: GetGroupChatMembersInput
  ): Promise<GetGroupChatMembersOutput> {
    const { groupChatId } = input;

    const members =
      await this.groupChatMemberRepository.getGroupChatMembers(groupChatId);

    return {
      members: members.map((member) => ({
        id: member.id,
        userId: member.userId,
        name: member.user?.name || "Usuário sem nome",
        imageUrl: member.user?.imageUrl,
        groupChatId: member.groupChatId,
        role: member.role,
        joinedAt: member.createdAt,
      })),
      count: members.length,
    };
  }
}
