import * as bcrypt from "bcrypt";
import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { ValidationError } from "../../../../shared/domain/errors/domain.error";

// ✅ Interface para política de senha
interface PasswordPolicy {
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

// ✅ Interface para configuração de segurança
interface PasswordConfig {
  saltRounds: number;
  policy: PasswordPolicy;
  blacklistEnabled: boolean;
  historyEnabled: boolean;
}

export class Password extends BaseValueObject<string> {
  // ✅ Salt rounds configurável via ENV
  private static readonly DEFAULT_SALT_ROUNDS = 12; // Aumento para maior segurança
  private static saltRounds: number = parseInt(
    process.env.BCRYPT_SALT_ROUNDS || "12"
  );

  // ✅ Política de senha robusta implementada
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

  // ✅ Blacklist de senhas comuns implementada
  private static readonly COMMON_PASSWORDS = new Set([
    // Top senhas mais comuns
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

    // Padrões sequenciais
    "12345678",
    "87654321",
    "abcdefgh",
    "qwertyui",
    "asdfghjk",

    // Palavras do dicionário comuns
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

    // Adicionar mais conforme necessário
  ]);

  // ✅ Histórico de senhas (simulado - em produção seria persistido)
  private static readonly PASSWORD_HISTORY = new Map<string, string[]>();
  private static readonly MAX_HISTORY_SIZE = 5;

  private static config: PasswordConfig = {
    saltRounds: Password.saltRounds,
    policy: Password.DEFAULT_POLICY,
    blacklistEnabled: process.env.PASSWORD_BLACKLIST_ENABLED !== "false",
    historyEnabled: process.env.PASSWORD_HISTORY_ENABLED !== "false",
  };

  private constructor(value: string, isHashed: boolean = false) {
    super(value); // Não hashar no construtor, fazer de forma assíncrona
    this.isHashed = isHashed;
  }

  private isHashed: boolean;

  // ✅ Método assíncrono implementado
  static async create(
    plainPassword: string,
    userId?: string
  ): Promise<Password> {
    try {

    // 1. Validar a política da senha
    Password.validatePasswordPolicy(plainPassword);

    // 2. Validar segurança (blacklist e histórico)
    await Password.validateSecurity(plainPassword, userId);

    // 3. Gerar o hash da senha
    const hashedValue = await bcrypt.hash(
      plainPassword,
      Password.config.saltRounds
    );

    // 4. Adicionar ao histórico se estiver habilitado
    if (userId && Password.config.historyEnabled) {
      Password.addToHistory(userId, hashedValue);
    }

    // 5. Criar a instância com o hash final
    return new Password(hashedValue, true);
    } catch(e){
      console.log('Erro ao criar senha:', e)
      throw e; // Re-lançar o erro ao invés de engolir
    }
  }

  static createFromHash(hashedPassword: string): Password {
    const instance = new Password(hashedPassword, true);
    return instance;
  }

  protected validate(): void {
    // A validação agora é feita de forma estática no método `create`.
    // Este método é mantido por exigência da classe base.
    if (!this._value) {
      throw new ValidationError("O valor da senha não pode ser nulo ou vazio.");
    }
  }

  // ✅ Validações robustas implementadas
  private static validatePasswordPolicy(password: string): void {
    const policy = Password.config.policy;

    // Validar comprimento
    if (password.length < policy.minLength) {
      throw new ValidationError(
        `Senha deve ter pelo menos ${policy.minLength} caracteres`
      );
    }

    if (password.length > policy.maxLength) {
      throw new ValidationError(
        `Senha muito longa (máximo ${policy.maxLength} caracteres)`
      );
    }

    // Validar minúsculas
    if (policy.requireLowercase) {
      const lowercaseCount = (password.match(/[a-z]/g) || []).length;
      if (lowercaseCount < policy.minLowercase) {
        throw new ValidationError(
          `Senha deve conter pelo menos ${
            policy.minLowercase
          } letra(s) minúscula(s)`
        );
      }
    }

    // Validar números
    if (policy.requireNumbers) {
      const numberCount = (password.match(/[0-9]/g) || []).length;
      if (numberCount < policy.minNumbers) {
        throw new ValidationError(
          `Senha deve conter pelo menos ${policy.minNumbers} número(s)`
        );
      }
    }

    // Validar padrões perigosos
    Password.validateDangerousPatterns(password);
  }

  private static validateDangerousPatterns(password: string): void {
    // Verificar sequências de letras
    if (/([a-zA-Z])\1{3,}/.test(password)) {
      throw new ValidationError(
        "Senha não pode conter caracteres repetidos em sequência"
      );
    }

    // Verificar padrões de teclado
    const keyboardPatterns = ["qwerty", "asdf", "1234", "zxcv"];
    for (const pattern of keyboardPatterns) {
      if (password.toLowerCase().includes(pattern)) {
        throw new ValidationError(
          "Senha não pode conter padrões sequenciais de teclado"
        );
      }
    }
  }

  // ✅ Validação de segurança: blacklist e histórico
  private static async validateSecurity(
    plainPassword: string,
    userId?: string
  ): Promise<void> {
    if (Password.config.blacklistEnabled) {
      Password.validateBlacklist(plainPassword);
    }

    if (userId && Password.config.historyEnabled) {
      await Password.validateHistory(userId, plainPassword);
    }
  }

  // ✅ Validação de blacklist
  private static validateBlacklist(password: string): void {
    if (Password.COMMON_PASSWORDS.has(password.toLowerCase())) {
      throw new ValidationError("Esta senha é muito comum, escolha outra");
    }

    // Adicionar validação de nome de usuário, e-mail, etc.
  }

  // ✅ Validação de histórico
  private static async validateHistory(
    userId: string,
    plainPassword: string
  ): Promise<void> {
    const history = Password.PASSWORD_HISTORY.get(userId) || [];
    for (const oldHash of history) {
      const match = await bcrypt.compare(plainPassword, oldHash);
      if (match) {
        throw new ValidationError("Não é permitido reutilizar senhas recentes");
      }
    }
  }

  private isHashedPassword(value: string): boolean {
    // Regex para identificar formato do hash do bcrypt
    return /^\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value);
  }

  async compare(plainPassword: string): Promise<boolean> {
    try {
      const result = await bcrypt.compare(plainPassword, this._value);
      return result;
    } catch (error) {
      console.error(`💥 Erro na comparação de senha:`, error);
      return false;
    }
  }

  getHash(): string {
    return this._value;
  }

  // ✅ Análise de força da senha
  analyzeStrength(): { score: number; level: string; feedback: string[] } {
    if (this.isHashed) {
      return { score: 100, level: "Hashed", feedback: ["Senha está hashada"] };
    }

    const password = this._value;
    let score = 0;
    const feedback: string[] = [];

    // Pontuação baseada em critérios
    if (password.length >= 8) score += 20;
    else feedback.push("Use pelo menos 8 caracteres");

    if (password.length >= 12) score += 10;
    else feedback.push("Senhas mais longas são mais seguras");

    if (/[a-z]/.test(password)) score += 15;
    else feedback.push("Adicione letras minúsculas");

    if (/[0-9]/.test(password)) score += 15;
    else feedback.push("Adicione números");

    if (/[^a-zA-Z0-9]/.test(password)) score += 15;
    else feedback.push("Adicione símbolos especiais");

    if (password.length >= 16) score += 10;

    // Penalidades
    if (/(.)\1{2,}/.test(password)) {
      score -= 10;
      feedback.push("Evite caracteres repetidos");
    }

    if (Password.COMMON_PASSWORDS.has(password.toLowerCase())) {
      score -= 30;
      feedback.push("Esta senha é muito comum");
    }

    // Determinar nível
    let level: string;
    if (score >= 80) level = "Muito Forte";
    else if (score >= 60) level = "Forte";
    else if (score >= 40) level = "Média";
    else if (score >= 20) level = "Fraca";
    else level = "Muito Fraca";

    return { score: Math.max(0, score), level, feedback };
  }

  // Métodos estáticos para administração
  static setSaltRounds(rounds: number): void {
    if (rounds < 10 || rounds > 20) {
      throw new Error("Salt rounds deve estar entre 10 e 20");
    }
    Password.saltRounds = rounds;
    Password.config.saltRounds = rounds;
  }

  static updatePolicy(policy: Partial<PasswordPolicy>): void {
    Password.config.policy = { ...Password.config.policy, ...policy };
  }

  static addToBlacklist(password: string): void {
    Password.COMMON_PASSWORDS.add(password.toLowerCase());
  }

  static removeFromBlacklist(password: string): void {
    Password.COMMON_PASSWORDS.delete(password.toLowerCase());
  }

  static getBlacklistSize(): number {
    return Password.COMMON_PASSWORDS.size;
  }

  private static addToHistory(userId: string, hashedPassword: string): void {
    if (!Password.PASSWORD_HISTORY.has(userId)) {
      Password.PASSWORD_HISTORY.set(userId, []);
    }

    const history = Password.PASSWORD_HISTORY.get(userId)!;
    history.unshift(hashedPassword);

    // Manter apenas os últimos N passwords
    if (history.length > Password.MAX_HISTORY_SIZE) {
      history.splice(Password.MAX_HISTORY_SIZE);
    }
  }

  static clearHistory(userId: string): void {
    Password.PASSWORD_HISTORY.delete(userId);
  }

  static getConfig(): PasswordConfig {
    return { ...Password.config };
  }

  static getPasswordRequirements(): string[] {
    const policy = Password.config.policy;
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
}
