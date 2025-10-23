import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { CommunityDescriptionValidationError } from "../errors/community.errors";

export class CommunityDescription extends BaseValueObject<string> {
  private static readonly MAX_LENGTH = 500;

  constructor(value: string) {
    super(value);
    this.validate();
  }

  protected validate(): void {
    if (this.value && this.value.length > CommunityDescription.MAX_LENGTH) {
      throw new CommunityDescriptionValidationError(
        `não pode exceder ${CommunityDescription.MAX_LENGTH} caracteres`
      );
    }

    // Check if description is only whitespace
    if (this.value && this.value.trim().length === 0) {
      throw new CommunityDescriptionValidationError(
        "não pode conter apenas espaços em branco"
      );
    }
  }

  static create(value?: string): CommunityDescription {
    return new CommunityDescription(value || "");
  }

  get displayValue(): string {
    return this.value.trim();
  }

  get hasContent(): boolean {
    return this.value.trim().length > 0;
  }

  get wordCount(): number {
    if (!this.hasContent) return 0;
    return this.value.trim().split(/\s+/).length;
  }

  get characterCount(): number {
    return this.value.length;
  }

  get remainingCharacters(): number {
    return CommunityDescription.MAX_LENGTH - this.characterCount;
  }

  truncate(maxLength: number): string {
    if (this.value.length <= maxLength) return this.value;
    return this.value.substring(0, maxLength) + "...";
  }
}
