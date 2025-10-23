import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class CommunityNotFoundError extends DomainError {
  constructor(communityId: string) {
    super(`Comunidade com ID ${communityId} não encontrada`);
    this.name = "CommunityNotFoundError";
  }
}

export class UnauthorizedCommunityAccessError extends DomainError {
  constructor(operation: string) {
    super(`Acesso não autorizado para operação na comunidade: ${operation}`);
    this.name = "UnauthorizedCommunityAccessError";
  }
}

export class InvalidCommunityDataError extends DomainError {
  constructor(field: string, value: any, reason?: string) {
    const message = reason
      ? `Dados inválidos para comunidade. Campo '${field}' com valor '${value}': ${reason}`
      : `Dados inválidos para comunidade. Campo '${field}' com valor '${value}'`;
    super(message);
    this.name = "InvalidCommunityDataError";
  }
}

export class CommunityNameValidationError extends DomainError {
  constructor(name: string, issue: string) {
    super(`Nome da comunidade inválido '${name}': ${issue}`);
    this.name = "CommunityNameValidationError";
  }
}

export class CommunityDescriptionValidationError extends DomainError {
  constructor(issue: string) {
    super(`Descrição da comunidade inválida: ${issue}`);
    this.name = "CommunityDescriptionValidationError";
  }
}

export class CommunityCategoryValidationError extends DomainError {
  constructor(category: string, issue: string) {
    super(`Categoria da comunidade inválida '${category}': ${issue}`);
    this.name = "CommunityCategoryValidationError";
  }
}

export class CommunityJoinRequestError extends DomainError {
  constructor(reason: string) {
    super(`Erro na solicitação de entrada na comunidade: ${reason}`);
    this.name = "CommunityJoinRequestError";
  }
}
