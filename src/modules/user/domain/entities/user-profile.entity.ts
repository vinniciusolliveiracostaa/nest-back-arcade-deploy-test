import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { Email } from "../../../auth/domain/value-objects";
import { ProfileImage, Description } from "../value-objects";

export interface UserStats {
  postsCount: number;
  followersCount: number;
  followingCount: number;
}

export class UserProfile extends BaseEntity {
  private constructor(
    id: string,
    private readonly _name: string,
    private readonly _email: Email,
    private _profileImage?: ProfileImage,
    private _bannerImage?: ProfileImage,
    private _description?: Description,
    private _isEmailConfirmed: boolean = false,
    private _stats?: UserStats,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
  }

  static create(
    id: string,
    name: string,
    email: string,
    isEmailConfirmed: boolean = false
  ): UserProfile {
    return new UserProfile(
      id,
      name,
      new Email(email),
      undefined,
      undefined,
      undefined,
      isEmailConfirmed
    );
  }

  static restore(
    id: string,
    name: string,
    email: string,
    profileImage?: string,
    bannerImage?: string,
    description?: string,
    isEmailConfirmed: boolean = false,
    stats?: UserStats,
    createdAt?: Date,
    updatedAt?: Date
  ): UserProfile {
    return new UserProfile(
      id,
      name,
      Email.createFromString(email),
      profileImage ? new ProfileImage(profileImage) : undefined,
      bannerImage ? new ProfileImage(bannerImage) : undefined,
      description ? new Description(description) : undefined,
      isEmailConfirmed,
      stats,
      createdAt,
      updatedAt
    );
  }

  // Getters
  get name(): string {
    return this._name;
  }

  get email(): Email {
    return this._email;
  }

  get profileImage(): ProfileImage | undefined {
    return this._profileImage;
  }

  get bannerImage(): ProfileImage | undefined {
    return this._bannerImage;
  }

  get description(): Description | undefined {
    return this._description;
  }

  get isEmailConfirmed(): boolean {
    return this._isEmailConfirmed;
  }

  get stats(): UserStats | undefined {
    return this._stats;
  }

  updateDescription(description?: string): void {
    this._description = description ? new Description(description) : undefined;
    this.updateTimestamp();
  }

  updateProfileImage(imageUrl?: string): void {
    this._profileImage = imageUrl ? new ProfileImage(imageUrl) : undefined;
    this.updateTimestamp();
  }

  updateBannerImage(imageUrl?: string): void {
    this._bannerImage = imageUrl ? new ProfileImage(imageUrl) : undefined;
    this.updateTimestamp();
  }

  removeProfileImage(): void {
    this._profileImage = undefined;
    this.updateTimestamp();
  }

  removeBannerImage(): void {
    this._bannerImage = undefined;
    this.updateTimestamp();
  }

  confirmEmail(): void {
    this._isEmailConfirmed = true;
    this.updateTimestamp();
  }

  updateStats(stats: UserStats): void {
    this._stats = stats;
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof UserProfile)) return false;
    return this.id === entity.id;
  }

  // Helper methods
  hasProfileImage(): boolean {
    return !!this._profileImage && !this._profileImage.isEmpty();
  }

  hasBannerImage(): boolean {
    return !!this._bannerImage && !this._bannerImage.isEmpty();
  }

  hasDescription(): boolean {
    return !!this._description && !this._description.isEmpty();
  }
}
