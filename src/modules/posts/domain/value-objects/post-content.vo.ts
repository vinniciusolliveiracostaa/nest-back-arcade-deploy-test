import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { PostContentValidationError } from "../errors/posts.errors";

export interface PostContentData {
  title?: string;
  body?: string;
}

export class PostContent extends BaseValueObject<PostContentData> {
  private static readonly MAX_TITLE_LENGTH = 280;
  private static readonly MAX_BODY_LENGTH = 2000;

  constructor(data: PostContentData) {
    super(data);
  }

  protected validate(): void {
    const { title, body } = this.value;

    // Must have either title or body
    if (
      (!title || title.trim().length === 0) &&
      (!body || body.trim().length === 0)
    ) {
      throw new PostContentValidationError(
        "deve ter pelo menos um título ou corpo do conteúdo"
      );
    }

    // Validate title length
    if (title && title.length > PostContent.MAX_TITLE_LENGTH) {
      throw new PostContentValidationError(
        `título não pode exceder ${PostContent.MAX_TITLE_LENGTH} caracteres`
      );
    }

    // Validate body length
    if (body && body.length > PostContent.MAX_BODY_LENGTH) {
      throw new PostContentValidationError(
        `corpo não pode exceder ${PostContent.MAX_BODY_LENGTH} caracteres`
      );
    }
  }

  static create(data: PostContentData): PostContent {
    return new PostContent({
      title: data.title?.trim(),
      body: data.body?.trim(),
    });
  }

  static fromTitleOnly(title: string): PostContent {
    return PostContent.create({ title });
  }

  static fromBodyOnly(body: string): PostContent {
    return PostContent.create({ body });
  }

  static fromTitleAndBody(title: string, body: string): PostContent {
    return PostContent.create({ title, body });
  }

  get title(): string | undefined {
    return this.value.title;
  }

  get body(): string | undefined {
    return this.value.body;
  }

  get hasTitle(): boolean {
    return !!(this.value.title && this.value.title.trim().length > 0);
  }

  get hasBody(): boolean {
    return !!(this.value.body && this.value.body.trim().length > 0);
  }

  get displayTitle(): string {
    return this.value.title?.trim() || "";
  }

  get displayBody(): string {
    return this.value.body?.trim() || "";
  }

  get combinedContent(): string {
    const parts = [];
    if (this.hasTitle) parts.push(this.displayTitle);
    if (this.hasBody) parts.push(this.displayBody);
    return parts.join("\n\n");
  }

  get totalCharacterCount(): number {
    return this.combinedContent.length;
  }

  get wordCount(): number {
    return this.combinedContent.trim().split(/\s+/).length;
  }

  get preview(): string {
    const content = this.combinedContent;
    if (content.length <= 150) return content;
    return content.substring(0, 147) + "...";
  }

  truncateTitle(maxLength: number): string {
    if (!this.hasTitle) return "";
    const title = this.displayTitle;
    if (title.length <= maxLength) return title;
    return title.substring(0, maxLength - 3) + "...";
  }

  truncateBody(maxLength: number): string {
    if (!this.hasBody) return "";
    const body = this.displayBody;
    if (body.length <= maxLength) return body;
    return body.substring(0, maxLength - 3) + "...";
  }
}
