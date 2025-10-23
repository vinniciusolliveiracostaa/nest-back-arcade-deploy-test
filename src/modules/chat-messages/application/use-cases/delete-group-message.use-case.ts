import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { GroupMessageRepository } from "../../domain/repositories/group-message.repository";
import { GROUP_MESSAGE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { GroupChatMemberRepository } from "../../domain/repositories/group-chat-member.repository";
import { GROUP_CHAT_MEMBER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";

export interface DeleteGroupMessageInput {
  groupChatId: string;
  messageId: string;
  userId: string;
}

export interface DeleteGroupMessageOutput {
  success: boolean;
  message: string;
}

@Injectable()
export class DeleteGroupMessageUseCase
  implements UseCase<DeleteGroupMessageInput, DeleteGroupMessageOutput>
{
  constructor(
    @Inject(GROUP_MESSAGE_REPOSITORY_TOKEN)
    private readonly groupMessageRepository: GroupMessageRepository,
    @Inject(GROUP_CHAT_MEMBER_REPOSITORY_TOKEN)
    private readonly groupChatMemberRepository: GroupChatMemberRepository
  ) {}

  async execute(
    input: DeleteGroupMessageInput
  ): Promise<DeleteGroupMessageOutput> {
    const { groupChatId, messageId, userId } = input;

    // 1. Buscar a mensagem
    const messageDetails =
      await this.groupMessageRepository.findMessageWithDetails(messageId);

    if (!messageDetails) {
      throw new NotFoundException(
        `Mensagem com ID ${messageId} não encontrada`
      );
    }

    // 2. Verificar se a mensagem pertence ao grupo correto
    if (messageDetails.groupChatId !== groupChatId) {
      throw new NotFoundException(
        `Mensagem não pertence ao grupo especificado`
      );
    }

    // 3. Buscar role do usuário no grupo
    const member = await this.groupChatMemberRepository.findByUserAndGroupChat(
      userId,
      groupChatId
    );

    if (!member) {
      throw new ForbiddenException("Você não é membro deste grupo");
    }

    // 4. Verificar permissões
    const isMessageOwner = messageDetails.senderId === userId;
    const isAdmin = member.role === CommunityRole.ADMIN;
    const isModerator = member.role === CommunityRole.MODERATOR;

    if (!isMessageOwner && !isAdmin && !isModerator) {
      throw new ForbiddenException(
        "Você não tem permissão para deletar esta mensagem"
      );
    }

    // 5. Deletar a mensagem
    await this.groupMessageRepository.deleteGroupMessage(messageId);

    return {
      success: true,
      message: isMessageOwner
        ? "Mensagem deletada com sucesso"
        : "Mensagem removida pelo administrador",
    };
  }
}
