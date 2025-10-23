import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { CommunityNameValidationError } from "../errors/community.errors";

export class CommunityName extends BaseValueObject<string> {
  constructor(value: string) {
    super(value);
    this.validate();
  }

  protected validate(): void {
    if (!this.value || this.value.trim().length === 0) {
      throw new CommunityNameValidationError(
        this.value,
        "nome não pode ser vazio"
      );
    }

    if (this.value.trim().length < 3) {
      throw new CommunityNameValidationError(
        this.value,
        "deve ter pelo menos 3 caracteres"
      );
    }

    if (this.value.length > 50) {
      throw new CommunityNameValidationError(
        this.value,
        "não pode exceder 50 caracteres"
      );
    }

    // Check for valid characters (letters, numbers, spaces, hyphens, underscores)
    const validPattern = /^[a-zA-Z0-9\s\-_À-ÿ]+$/;
    if (!validPattern.test(this.value)) {
      throw new CommunityNameValidationError(
        this.value,
        "contém caracteres inválidos"
      );
    }
  }

  static create(value: string): CommunityName {
    return new CommunityName(value.trim());
  }

  get displayValue(): string {
    return this.value.trim();
  }

  get searchableValue(): string {
    return this.value.toLowerCase().trim();
  }

  isValidForSearch(): boolean {
    return this.value.trim().length >= 3;
  }
}
