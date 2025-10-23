import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class SelfFollowError extends DomainError {
  constructor(userId: string) {
    super(`Usuário ${userId} não pode seguir a si mesmo`);
    this.name = "SelfFollowError";
  }
}

export class FollowNotFoundError extends DomainError {
  constructor(followerId: string, followedId: string) {
    super(
      `Relacionamento de seguimento entre ${followerId} e ${followedId} não encontrado`
    );
    this.name = "FollowNotFoundError";
  }
}

export class AlreadyFollowingError extends DomainError {
  constructor(followerId: string, followedId: string) {
    super(`Usuário ${followerId} já está seguindo ${followedId}`);
    this.name = "AlreadyFollowingError";
  }
}

export class FollowOperationError extends DomainError {
  constructor(operation: string, reason: string) {
    super(`Erro na operação de seguimento '${operation}': ${reason}`);
    this.name = "FollowOperationError";
  }
}

export class InvalidFollowRelationshipError extends DomainError {
  constructor(reason: string) {
    super(`Relacionamento de seguimento inválido: ${reason}`);
    this.name = "InvalidFollowRelationshipError";
  }
}
