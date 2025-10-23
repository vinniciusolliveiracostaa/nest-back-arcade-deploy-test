import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class InvalidJoinRequestOperationError extends DomainError {
  constructor(operation: string, currentStatus: string) {
    super(
      `Não é possível ${operation}. Solicitação está atualmente: ${currentStatus}`
    );
    this.name = "InvalidJoinRequestOperationError";
  }
}

export class JoinRequestStatusError extends DomainError {
  constructor(allowedStatus: string, currentStatus: string) {
    super(
      `Operação permitida apenas para solicitações ${allowedStatus}. Status atual: ${currentStatus}`
    );
    this.name = "JoinRequestStatusError";
  }
}

export class GroupChatNotFoundError extends DomainError {
  constructor(groupChatId: string) {
    super(`Grupo de chat com ID ${groupChatId} não encontrado`);
    this.name = "GroupChatNotFoundError";
  }
}

export class UnauthorizedChatAccessError extends DomainError {
  constructor(operation: string) {
    super(`Acesso não autorizado para operação: ${operation}`);
    this.name = "UnauthorizedChatAccessError";
  }
}

export class InvalidChatMemberError extends DomainError {
  constructor(reason: string) {
    super(`Erro de membro do chat: ${reason}`);
    this.name = "InvalidChatMemberError";
  }
}

export class ChatJoinRequestError extends DomainError {
  constructor(reason: string) {
    super(`Erro na solicitação de entrada no chat: ${reason}`);
    this.name = "ChatJoinRequestError";
  }
}
