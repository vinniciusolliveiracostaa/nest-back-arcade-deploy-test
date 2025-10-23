import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class UnauthorizedProfileAccessError extends DomainError {
  constructor(message = "Você só pode atualizar seu próprio perfil") {
    super(message);
    this.name = "UnauthorizedProfileAccessError";
  }
}

export class ProfileImageUploadError extends DomainError {
  constructor(message = "Erro ao fazer upload da imagem de perfil") {
    super(message);
    this.name = "ProfileImageUploadError";
  }
}

export class BannerImageUploadError extends DomainError {
  constructor(message = "Erro ao fazer upload da imagem de banner") {
    super(message);
    this.name = "BannerImageUploadError";
  }
}

export class UserNotFoundError extends DomainError {
  constructor(userId: string) {
    super(`Usuário com ID ${userId} não encontrado`);
    this.name = "UserNotFoundError";
  }
}

export class InvalidUserIdError extends DomainError {
  constructor(userId: string) {
    super(`ID de usuário inválido: ${userId}`);
    this.name = "InvalidUserIdError";
  }
}
