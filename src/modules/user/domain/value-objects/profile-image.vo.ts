import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { ValidationError } from "../../../../shared/domain/errors/domain.error";

export class ProfileImage extends BaseValueObject<string> {
  constructor(imageUrl: string) {
    super(imageUrl?.trim());
  }

  protected validate(): void {
    if (!this._value) {
      return; // ProfileImage é opcional
    }

    // Validação básica de URL
    try {
      new URL(this._value);
    } catch {
      throw new ValidationError("URL da imagem de perfil inválida");
    }

    // Verificar se é uma URL de imagem válida
    const imageUrlRegex = /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i;
    const isCloudinaryUrl = this._value.includes("cloudinary.com");
    const isLocalUrl = this._value.startsWith("/uploads/");

    if (!imageUrlRegex.test(this._value) && !isCloudinaryUrl && !isLocalUrl) {
      throw new ValidationError("URL deve apontar para uma imagem válida");
    }
  }

  toString(): string {
    return this._value || "";
  }

  isEmpty(): boolean {
    return !this._value || this._value.trim() === "";
  }
}
