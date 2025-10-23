import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { TextColorValidationError } from "../errors/posts.errors";

export class TextColor extends BaseValueObject<string> {
  private static readonly VALID_COLORS = [
    "#000000", // Black
    "#FFFFFF", // White
    "#FF0000", // Red
    "#00FF00", // Green
    "#0000FF", // Blue
    "#FFFF00", // Yellow
    "#FF00FF", // Magenta
    "#00FFFF", // Cyan
    "#808080", // Gray
    "#800000", // Maroon
    "#008000", // Dark Green
    "#000080", // Navy
    "#800080", // Purple
    "#FFA500", // Orange
    "#FFC0CB", // Pink
  ];

  constructor(value: string) {
    super(value);
  }

  protected validate(): void {
    if (!this.value || this.value.trim().length === 0) {
      throw new TextColorValidationError(
        this.value,
        "cor não pode estar vazia ou ser inválida"
      );
    }

    // Validate hex color format
    const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (!hexColorRegex.test(this.value)) {
      throw new TextColorValidationError(
        this.value,
        "deve estar no formato hexadecimal (#RRGGBB ou #RGB)"
      );
    }

    // Optionally validate against allowed colors
    if (!TextColor.VALID_COLORS.includes(this.value.toUpperCase())) {
      throw new TextColorValidationError(
        this.value,
        "cor não está na lista de cores permitidas"
      );
    }
  }

  static create(color: string): TextColor {
    return new TextColor(color.toUpperCase().trim());
  }

  static fromName(colorName: string): TextColor {
    const colorMap: Record<string, string> = {
      black: "#000000",
      white: "#FFFFFF",
      red: "#FF0000",
      green: "#00FF00",
      blue: "#0000FF",
      yellow: "#FFFF00",
      magenta: "#FF00FF",
      cyan: "#00FFFF",
      gray: "#808080",
      maroon: "#800000",
      darkgreen: "#008000",
      navy: "#000080",
      purple: "#800080",
      orange: "#FFA500",
      pink: "#FFC0CB",
    };

    const normalizedName = colorName.toLowerCase().trim();
    const hexColor = colorMap[normalizedName];

    if (!hexColor) {
      throw new TextColorValidationError(
        colorName,
        "nome de cor não reconhecido"
      );
    }

    return new TextColor(hexColor);
  }

  static getValidColors(): string[] {
    return [...TextColor.VALID_COLORS];
  }

  static getDefaultColor(): TextColor {
    return new TextColor("#000000");
  }

  get hexValue(): string {
    return this.value;
  }

  get rgbValue(): { r: number; g: number; b: number } {
    const hex = this.value.replace("#", "");
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return { r, g, b };
  }

  get cssValue(): string {
    return this.value;
  }

  isDark(): boolean {
    const { r, g, b } = this.rgbValue;
    // Using luminance formula
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.5;
  }

  isLight(): boolean {
    return !this.isDark();
  }

  getContrastColor(): TextColor {
    return this.isDark() ? new TextColor("#FFFFFF") : new TextColor("#000000");
  }

  toRgbString(): string {
    const { r, g, b } = this.rgbValue;
    return `rgb(${r}, ${g}, ${b})`;
  }

  toRgbaString(alpha: number = 1): string {
    const { r, g, b } = this.rgbValue;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
