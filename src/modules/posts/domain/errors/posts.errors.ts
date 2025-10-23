import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class PostNotFoundError extends DomainError {
  constructor(postId: string) {
    super(`Post com ID ${postId} não encontrado`);
    this.name = "PostNotFoundError";
  }
}

export class UnauthorizedPostAccessError extends DomainError {
  constructor(operation: string) {
    super(`Acesso não autorizado para operação no post: ${operation}`);
    this.name = "UnauthorizedPostAccessError";
  }
}

export class PostContentValidationError extends DomainError {
  constructor(issue: string) {
    super(`Conteúdo do post inválido: ${issue}`);
    this.name = "PostContentValidationError";
  }
}

export class CommentValidationError extends DomainError {
  constructor(issue: string) {
    super(`Comentário inválido: ${issue}`);
    this.name = "CommentValidationError";
  }
}

export class TextColorValidationError extends DomainError {
  constructor(color: string, issue: string) {
    super(`Cor de texto inválida '${color}': ${issue}`);
    this.name = "TextColorValidationError";
  }
}

export class PostImageUploadError extends DomainError {
  constructor(reason: string) {
    super(`Erro no upload da imagem do post: ${reason}`);
    this.name = "PostImageUploadError";
  }
}

export class PostLikeError extends DomainError {
  constructor(reason: string) {
    super(`Erro na curtida do post: ${reason}`);
    this.name = "PostLikeError";
  }
}
