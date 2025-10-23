import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { ValidationError } from "../../../../shared/domain/errors/domain.error";

export class Description extends BaseValueObject<string> {
  constructor(description: string) {
    super(description?.trim());
  }

  protected validate(): void {
    if (!this._value) {
      return; // Description é opcional
    }

    if (this._value.length > 500) {
      throw new ValidationError("Descrição deve ter no máximo 500 caracteres");
    }

    // Verificar se não contém apenas espaços
    if (this._value.trim().length === 0) {
      throw new ValidationError(
        "Descrição não pode ser apenas espaços em branco"
      );
    }
  }

  toString(): string {
    return this._value || "";
  }

  isEmpty(): boolean {
    return !this._value || this._value.trim() === "";
  }
}
