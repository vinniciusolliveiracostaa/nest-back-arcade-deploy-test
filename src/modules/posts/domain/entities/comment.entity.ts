import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { CommentValidationError } from "../errors/posts.errors";

export class Comment extends BaseEntity {
  constructor(
    public readonly postId: string,
    public readonly userId: string,
    public readonly content: string,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this.validateContent();
  }

  private validateContent(): void {
    if (!this.content || this.content.trim().length === 0) {
      throw new CommentValidationError("conteúdo não pode estar vazio");
    }

    if (this.content.length > 500) {
      throw new CommentValidationError("não pode exceder 500 caracteres");
    }
  }

  static create(data: {
    postId: string;
    userId: string;
    content: string;
  }): Comment {
    return new Comment(data.postId, data.userId, data.content.trim());
  }

  static restore(
    id: string,
    postId: string,
    userId: string,
    content: string,
    createdAt: Date,
    updatedAt?: Date
  ): Comment {
    return new Comment(postId, userId, content, id, createdAt, updatedAt);
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof Comment && entity.id === this.id;
  }

  belongsToPost(postId: string): boolean {
    return this.postId === postId;
  }

  belongsToUser(userId: string): boolean {
    return this.userId === userId;
  }

  get displayContent(): string {
    return this.content.trim();
  }

  get wordCount(): number {
    return this.content.trim().split(/\s+/).length;
  }

  get characterCount(): number {
    return this.content.length;
  }

  canBeEditedBy(userId: string): boolean {
    return this.userId === userId;
  }

  canBeDeletedBy(userId: string): boolean {
    return this.userId === userId;
  }
}
