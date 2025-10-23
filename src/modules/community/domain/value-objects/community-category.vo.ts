import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { CommunityCategoryValidationError } from "../errors/community.errors";

export enum CommunityCategory {
  GAMING = "gaming",
  TECHNOLOGY = "technology",
  EDUCATION = "education",
  ENTERTAINMENT = "entertainment",
  SPORTS = "sports",
  MUSIC = "music",
  ART = "art",
  LIFESTYLE = "lifestyle",
  BUSINESS = "business",
  GENERAL = "general",
}

export class CommunityCategoryVO extends BaseValueObject<CommunityCategory> {
  constructor(value: CommunityCategory) {
    super(value);
    this.validate();
  }

  protected validate(): void {
    if (!this.value) {
      throw new CommunityCategoryValidationError(
        "",
        "categoria não pode ser vazia"
      );
    }

    if (!Object.values(CommunityCategory).includes(this.value)) {
      throw new CommunityCategoryValidationError(
        this.value,
        "categoria não é válida"
      );
    }
  }

  static create(value: string): CommunityCategoryVO {
    const normalizedValue = value.toLowerCase() as CommunityCategory;
    return new CommunityCategoryVO(normalizedValue);
  }

  static fromString(categoryString: string): CommunityCategoryVO {
    return CommunityCategoryVO.create(categoryString);
  }

  get displayName(): string {
    const displayNames: Record<CommunityCategory, string> = {
      [CommunityCategory.GAMING]: "Gaming",
      [CommunityCategory.TECHNOLOGY]: "Tecnologia",
      [CommunityCategory.EDUCATION]: "Educação",
      [CommunityCategory.ENTERTAINMENT]: "Entretenimento",
      [CommunityCategory.SPORTS]: "Esportes",
      [CommunityCategory.MUSIC]: "Música",
      [CommunityCategory.ART]: "Arte",
      [CommunityCategory.LIFESTYLE]: "Estilo de Vida",
      [CommunityCategory.BUSINESS]: "Negócios",
      [CommunityCategory.GENERAL]: "Geral",
    };

    return displayNames[this.value];
  }

  get icon(): string {
    const icons: Record<CommunityCategory, string> = {
      [CommunityCategory.GAMING]: "🎮",
      [CommunityCategory.TECHNOLOGY]: "💻",
      [CommunityCategory.EDUCATION]: "📚",
      [CommunityCategory.ENTERTAINMENT]: "🎬",
      [CommunityCategory.SPORTS]: "⚽",
      [CommunityCategory.MUSIC]: "🎵",
      [CommunityCategory.ART]: "🎨",
      [CommunityCategory.LIFESTYLE]: "✨",
      [CommunityCategory.BUSINESS]: "💼",
      [CommunityCategory.GENERAL]: "🌐",
    };

    return icons[this.value];
  }

  isGaming(): boolean {
    return this.value === CommunityCategory.GAMING;
  }

  isTechnology(): boolean {
    return this.value === CommunityCategory.TECHNOLOGY;
  }

  static getAllCategories(): CommunityCategory[] {
    return Object.values(CommunityCategory);
  }

  static getCategoryOptions(): Array<{
    value: CommunityCategory;
    label: string;
    icon: string;
  }> {
    return CommunityCategoryVO.getAllCategories().map((category) => {
      const vo = new CommunityCategoryVO(category);
      return {
        value: category,
        label: vo.displayName,
        icon: vo.icon,
      };
    });
  }
}
