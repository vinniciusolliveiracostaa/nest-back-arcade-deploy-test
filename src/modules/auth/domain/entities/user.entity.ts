import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { Email, Password } from "../value-objects";
import { UserRole } from "../enums/user-role.enum";
import crypto from "crypto"

// Função robusta para gerar UUID sem dependência externa
function generateUUID(): string {
  // Usar crypto.randomUUID() se disponível (Node.js >= 14.17.0)
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback para implementação manual
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export class User extends BaseEntity {
  private constructor(
    id: string,
    private readonly _name: string,
    private readonly _email: Email,
    private _password: Password,
    private readonly _role: UserRole = UserRole.USER,
    private _isEmailConfirmed: boolean = false,
    private _verificationCode?: string,
    private _resetPasswordCode?: string,
    private _resetPasswordExpires?: Date,
    createdAt?: Date | string,
    updatedAt?: Date | string
  ) {
    super(
      id,
      createdAt
        ? typeof createdAt === "string"
          ? new Date(createdAt)
          : createdAt
        : undefined,
      updatedAt
        ? typeof updatedAt === "string"
          ? new Date(updatedAt)
          : updatedAt
        : undefined
    );
  }

  static async create(
    name: string,
    email: string,
    password: string,
    id?: string
  ): Promise<User> {
    // Validações de entrada
    if (!name || name.trim().length < 2) {
      throw new Error("Nome deve ter pelo menos 2 caracteres");
    }

    if (name.trim().length > 100) {
      throw new Error("Nome não pode exceder 100 caracteres");
    }

    // Sanitização básica do nome (remover caracteres perigosos)
    const sanitizedName = name.trim().replace(/[<>\"'&]/g, "");

    return new User(
      id || generateUUID(),
      sanitizedName,
      new Email(email),
      await Password.create(password),
      UserRole.USER,
      false,
      undefined,
      undefined,
      undefined
    );
  }

  static restore(
    id: string,
    name: string,
    email: string,
    hashedPassword: string,
    role: UserRole,
    isEmailConfirmed: boolean,
    verificationCode?: string,
    resetPasswordCode?: string,
    resetPasswordExpires?: Date,
    createdAt?: Date | string,
    updatedAt?: Date | string
  ): User {
    return new User(
      id,
      name,
      Email.createFromString(email),
      Password.createFromHash(hashedPassword),
      role,
      isEmailConfirmed,
      verificationCode,
      resetPasswordCode,
      resetPasswordExpires,
      createdAt,
      updatedAt
    );
  }

  get name(): string {
    return this._name;
  }

  get email(): Email {
    return this._email;
  }

  get password(): Password {
    return this._password;
  }

  get role(): UserRole {
    return this._role;
  }

  get isEmailConfirmed(): boolean {
    return this._isEmailConfirmed;
  }

  get verificationCode(): string | undefined {
    return this._verificationCode;
  }

  get resetPasswordCode(): string | undefined {
    return this._resetPasswordCode;
  }

  get resetPasswordExpires(): Date | undefined {
    return this._resetPasswordExpires;
  }

  confirmEmail(): void {
    this._isEmailConfirmed = true;
    this._verificationCode = undefined;
    this.updateTimestamp();
  }

  setVerificationCode(code: string): void {
    this._verificationCode = code;
    this.updateTimestamp();
  }

  setResetPasswordCode(code: string, expiresInMinutes: number = 15): void {
    // Tempo de expiração configurável via parâmetro
    this._resetPasswordCode = code;
    this._resetPasswordExpires = new Date(
      Date.now() + expiresInMinutes * 60 * 1000
    );
    this.updateTimestamp();
  }

  clearResetPasswordCode(): void {
    this._resetPasswordCode = undefined;
    this._resetPasswordExpires = undefined;
    this.updateTimestamp();
  }

  updatePassword(newPassword: Password): void {
    this._password = newPassword;
    this.updateTimestamp();
  }

  isResetPasswordCodeValid(code: string): boolean {
    return (
      this._resetPasswordCode === code &&
      this._resetPasswordExpires &&
      this._resetPasswordExpires > new Date()
    );
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof User)) return false;
    return this.id === entity.id;
  }
}
