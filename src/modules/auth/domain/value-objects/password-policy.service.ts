import { Injectable } from "@nestjs/common";

export interface PasswordPolicy {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
  minSymbols: number;
  minNumbers: number;
  minUppercase: number;
  minLowercase: number;
}

export interface PasswordConfig {
  saltRounds: number;
  policy: PasswordPolicy;
  blacklistEnabled: boolean;
  historyEnabled: boolean;
}

@Injectable()
export class PasswordPolicyService {
  private static readonly DEFAULT_SALT_ROUNDS = 12;
  private static saltRounds: number = parseInt(
    process.env.BCRYPT_SALT_ROUNDS || "12"
  );

  private static readonly DEFAULT_POLICY: PasswordPolicy = {
    minLength: parseInt(process.env.PASSWORD_MIN_LENGTH || "8"),
    maxLength: parseInt(process.env.PASSWORD_MAX_LENGTH || "100"),
    requireUppercase: process.env.PASSWORD_REQUIRE_UPPERCASE !== "false",
    requireLowercase: process.env.PASSWORD_REQUIRE_LOWERCASE !== "false",
    requireNumbers: process.env.PASSWORD_REQUIRE_NUMBERS !== "false",
    requireSymbols: false,
    minSymbols: 0,
    minNumbers: parseInt(process.env.PASSWORD_MIN_NUMBERS || "1"),
    minUppercase: parseInt(process.env.PASSWORD_MIN_UPPERCASE || "1"),
    minLowercase: parseInt(process.env.PASSWORD_MIN_LOWERCASE || "1"),
  };

  private static readonly COMMON_PASSWORDS = new Set([
    "password",
    "123456",
    "123456789",
    "qwerty",
    "abc123",
    "password123",
    "admin",
    "letmein",
    "welcome",
    "monkey",
    "1234567890",
    "password1",
    "qwerty123",
    "admin123",
    "root",
    "user",
    "guest",
    "test",
    "demo",
    "123123",
    "111111",
    "000000",
    "password!",
    "Password1",
    "Welcome1",
    "12345678",
    "87654321",
    "abcdefgh",
    "qwertyui",
    "asdfghjk",
    "computer",
    "internet",
    "security",
    "network",
    "system",
    "server",
    "database",
    "application",
    "website",
    "service",
    "platform",
  ]);

  private static readonly PASSWORD_HISTORY = new Map<string, string[]>();
  private static readonly MAX_HISTORY_SIZE = 5;

  private static config: PasswordConfig = {
    saltRounds: PasswordPolicyService.saltRounds,
    policy: PasswordPolicyService.DEFAULT_POLICY,
    blacklistEnabled: process.env.PASSWORD_BLACKLIST_ENABLED !== "false",
    historyEnabled: process.env.PASSWORD_HISTORY_ENABLED !== "false",
  };

  validatePasswordPolicy(password: string): void {
    const policy = PasswordPolicyService.config.policy;

    // Validar comprimento
    if (password.length < policy.minLength) {
      throw new Error(
        `Senha deve ter pelo menos ${policy.minLength} caracteres`
      );
    }

    if (password.length > policy.maxLength) {
      throw new Error(
        `Senha muito longa (máximo ${policy.maxLength} caracteres)`
      );
    }

    // Validar maiúsculas
    if (policy.requireUppercase) {
      const uppercaseCount = (password.match(/[A-Z]/g) || []).length;
      if (uppercaseCount < policy.minUppercase) {
        throw new Error(
          `Senha deve conter pelo menos ${policy.minUppercase} letra(s) maiúscula(s)`
        );
      }
    }

    // Validar minúsculas
    if (policy.requireLowercase) {
      const lowercaseCount = (password.match(/[a-z]/g) || []).length;
      if (lowercaseCount < policy.minLowercase) {
        throw new Error(
          `Senha deve conter pelo menos ${policy.minLowercase} letra(s) minúscula(s)`
        );
      }
    }

    // Validar números
    if (policy.requireNumbers) {
      const numberCount = (password.match(/[0-9]/g) || []).length;
      if (numberCount < policy.minNumbers) {
        throw new Error(
          `Senha deve conter pelo menos ${policy.minNumbers} número(s)`
        );
      }
    }

    // Validar símbolos
    if (policy.requireSymbols) {
      const symbolCount = (
        password.match(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/g) || []
      ).length;
      if (symbolCount < policy.minSymbols) {
        throw new Error(
          `Senha deve conter pelo menos ${policy.minSymbols} símbolo(s) especial(ais)`
        );
      }
    }

    // Validar padrões perigosos
    this.validateDangerousPatterns(password);
  }

  private validateDangerousPatterns(password: string): void {
    // Verificar sequências de letras
    if (/([a-zA-Z])\1{3,}/.test(password)) {
      throw new Error(
        "Senha não pode conter caracteres repetidos em sequência"
      );
    }

    // Verificar padrões de teclado
    const keyboardPatterns = ["qwerty", "asdf", "1234", "zxcv"];
    for (const pattern of keyboardPatterns) {
      if (password.toLowerCase().includes(pattern)) {
        throw new Error("Senha não pode conter padrões sequenciais de teclado");
      }
    }
  }

  validateBlacklist(password: string): void {
    if (!PasswordPolicyService.config.blacklistEnabled) return;

    if (PasswordPolicyService.COMMON_PASSWORDS.has(password.toLowerCase())) {
      throw new Error("Senha muito comum. Escolha uma senha mais segura.");
    }
  }

  async validateHistory(userId: string, plainPassword: string): Promise<void> {
    if (!PasswordPolicyService.config.historyEnabled) return;

    const history = PasswordPolicyService.PASSWORD_HISTORY.get(userId);
    if (!history) return;

    const bcrypt = await import("bcrypt");

    for (const hashedPassword of history) {
      const isMatch = await bcrypt.compare(plainPassword, hashedPassword);
      if (isMatch) {
        throw new Error(
          "Senha já foi utilizada recentemente. Escolha uma senha diferente."
        );
      }
    }
  }

  addToHistory(userId: string, hashedPassword: string): void {
    if (!PasswordPolicyService.config.historyEnabled) return;

    if (!PasswordPolicyService.PASSWORD_HISTORY.has(userId)) {
      PasswordPolicyService.PASSWORD_HISTORY.set(userId, []);
    }

    const history = PasswordPolicyService.PASSWORD_HISTORY.get(userId)!;
    history.unshift(hashedPassword);

    // Manter apenas os últimos N passwords
    if (history.length > PasswordPolicyService.MAX_HISTORY_SIZE) {
      history.splice(PasswordPolicyService.MAX_HISTORY_SIZE);
    }
  }

  // Métodos estáticos para administração
  static setSaltRounds(rounds: number): void {
    if (rounds < 10 || rounds > 20) {
      throw new Error("Salt rounds deve estar entre 10 e 20");
    }
    PasswordPolicyService.saltRounds = rounds;
    PasswordPolicyService.config.saltRounds = rounds;
  }

  static updatePolicy(policy: Partial<PasswordPolicy>): void {
    PasswordPolicyService.config.policy = {
      ...PasswordPolicyService.config.policy,
      ...policy,
    };
  }

  static addToBlacklist(password: string): void {
    PasswordPolicyService.COMMON_PASSWORDS.add(password.toLowerCase());
  }

  static removeFromBlacklist(password: string): void {
    PasswordPolicyService.COMMON_PASSWORDS.delete(password.toLowerCase());
  }

  static getBlacklistSize(): number {
    return PasswordPolicyService.COMMON_PASSWORDS.size;
  }

  static clearHistory(userId: string): void {
    PasswordPolicyService.PASSWORD_HISTORY.delete(userId);
  }

  static getConfig(): PasswordConfig {
    return { ...PasswordPolicyService.config };
  }

  static getPasswordRequirements(): string[] {
    const policy = PasswordPolicyService.config.policy;
    const requirements: string[] = [];

    requirements.push(
      `Entre ${policy.minLength} e ${policy.maxLength} caracteres`
    );

    if (policy.requireUppercase) {
      requirements.push(
        `Pelo menos ${policy.minUppercase} letra(s) maiúscula(s)`
      );
    }

    if (policy.requireLowercase) {
      requirements.push(
        `Pelo menos ${policy.minLowercase} letra(s) minúscula(s)`
      );
    }

    if (policy.requireNumbers) {
      requirements.push(`Pelo menos ${policy.minNumbers} número(s)`);
    }

    if (policy.requireSymbols) {
      requirements.push(
        `Pelo menos ${policy.minSymbols} símbolo(s) especial(ais)`
      );
    }

    requirements.push("Não pode ser uma senha comum");
    requirements.push("Não pode reutilizar senhas recentes");

    return requirements;
  }

  static getSaltRounds(): number {
    return PasswordPolicyService.config.saltRounds;
  }
}
