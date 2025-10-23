import { randomUUID } from "crypto";

export abstract class BaseEntity {
  private readonly _id: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;
  private _version: number = 1;
  private _deletedAt?: Date;
  private _createdBy?: string;
  private _updatedBy?: string;

  constructor(id?: string, createdAt?: Date, updatedAt?: Date) {
    this._id = id || randomUUID();
    this._createdAt = createdAt || new Date();
    this._updatedAt = updatedAt || new Date();
  }

  get id(): string {
    return this._id;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get version(): number {
    return this._version;
  }

  get deletedAt(): Date | undefined {
    return this._deletedAt;
  }

  get createdBy(): string | undefined {
    return this._createdBy;
  }

  get updatedBy(): string | undefined {
    return this._updatedBy;
  }

  protected updateTimestamp(updatedBy?: string): void {
    this._updatedAt = new Date();
    this._version += 1;
    if (updatedBy) {
      this._updatedBy = updatedBy;
    }
  }

  protected softDelete(deletedBy?: string): void {
    this._deletedAt = new Date();
    if (deletedBy) {
      this._updatedBy = deletedBy;
    }
    this.updateTimestamp();
  }

  protected restore(): void {
    this._deletedAt = undefined;
    this.updateTimestamp();
  }

  isDeleted(): boolean {
    return !!this._deletedAt;
  }

  isNew(): boolean {
    return (
      this._version === 1 &&
      new Date().getTime() - this._createdAt.getTime() < 5000
    ); // 5 segundos
  }

  getAge(): number {
    return new Date().getTime() - this._createdAt.getTime();
  }

  getAgeInDays(): number {
    return Math.floor(this.getAge() / (1000 * 60 * 60 * 24));
  }

  abstract equals(entity: BaseEntity): boolean;
}
