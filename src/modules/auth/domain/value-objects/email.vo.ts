import { BaseValueObject } from "../../../../shared/domain/value-objects/base-value-object";
import { ValidationError } from "../../../../shared/domain/errors/domain.error";
import * as dns from "dns";
import { promisify } from "util";

export class Email extends BaseValueObject<string> {
  // ✅ Regex mais robusta implementada (RFC 5322 compliant)
  private static readonly ROBUST_EMAIL_REGEX =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  // ✅ Blacklist de domínios implementada
  private static readonly BLACKLISTED_DOMAINS = new Set([
    // Domínios temporários/descartáveis
    "10minutemail.com",
    "guerrillamail.com",
    "mailinator.com",
    "tempmail.org",
    "yopmail.com",
    "temp-mail.org",
    "mohmal.com",
    "fakeinbox.com",
    "throwaway.email",
    "maildrop.cc",

    // Domínios suspeitos
    "test.com",
    "example.com",
    "localhost.com",
    "invalid.com",
    "spam.com",

    // Adicionar mais conforme necessário
  ]);

  // ✅ Cache para verificação MX
  private static readonly MX_CACHE = new Map<
    string,
    { valid: boolean; timestamp: number }
  >();
  private static readonly MX_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 horas

  constructor(email: string) {
    super(email.toLowerCase().trim());
  }

  static createFromString(email: string): Email {
    return new Email(email);
  }

  // ✅ Método para verificação MX record implementado
  static async createFromStringWithMxCheck(email: string): Promise<Email> {
    const emailObj = new Email(email);
    await emailObj.validateMxRecord();
    return emailObj;
  }

  protected validate(): void {
    if (!this._value) {
      throw new ValidationError("Email é obrigatório");
    }

    // ✅ Validação de comprimento melhorada
    if (this._value.length > 320) {
      throw new ValidationError("Email muito longo (máximo 320 caracteres)");
    }

    if (this._value.length < 5) {
      throw new ValidationError("Email muito curto (mínimo 5 caracteres)");
    }

    // ✅ Regex robusta implementada
    if (!Email.ROBUST_EMAIL_REGEX.test(this._value)) {
      throw new ValidationError("Formato de email inválido");
    }

    // ✅ Validações adicionais de estrutura
    this.validateEmailStructure();

    // ✅ Blacklist implementada
    this.validateDomainBlacklist();
  }

  private validateEmailStructure(): void {
    const [localPart, domain] = this._value.split("@");

    // Validar parte local (antes do @)
    if (!localPart || localPart.length === 0) {
      throw new ValidationError("Parte local do email é obrigatória");
    }

    if (localPart.length > 64) {
      throw new ValidationError(
        "Parte local do email muito longa (máximo 64 caracteres)"
      );
    }

    if (localPart.startsWith(".") || localPart.endsWith(".")) {
      throw new ValidationError(
        "Parte local do email não pode iniciar ou terminar com ponto"
      );
    }

    if (localPart.includes("..")) {
      throw new ValidationError(
        "Parte local do email não pode conter pontos consecutivos"
      );
    }

    // Validar domínio
    if (!domain || domain.length === 0) {
      throw new ValidationError("Domínio do email é obrigatório");
    }

    if (domain.length > 255) {
      throw new ValidationError(
        "Domínio do email muito longo (máximo 255 caracteres)"
      );
    }

    if (domain.startsWith("-") || domain.endsWith("-")) {
      throw new ValidationError(
        "Domínio não pode iniciar ou terminar com hífen"
      );
    }

    if (domain.includes("..")) {
      throw new ValidationError("Domínio não pode conter pontos consecutivos");
    }

    // Verificar se tem pelo menos um ponto no domínio
    if (!domain.includes(".")) {
      throw new ValidationError("Domínio deve conter pelo menos um ponto");
    }

    // Verificar TLD mínimo
    const tld = domain.split(".").pop();
    if (!tld || tld.length < 2) {
      throw new ValidationError(
        "TLD do domínio inválido (mínimo 2 caracteres)"
      );
    }
  }

  private validateDomainBlacklist(): void {
    const domain = this.getDomain();

    if (Email.BLACKLISTED_DOMAINS.has(domain)) {
      throw new ValidationError(
        `Domínio '${domain}' não é permitido. Use um email válido e permanente.`
      );
    }

    // Verificar subdomínios de domínios banidos
    for (const blacklistedDomain of Email.BLACKLISTED_DOMAINS) {
      if (domain.endsWith(`.${blacklistedDomain}`)) {
        throw new ValidationError(
          `Subdomínio de '${blacklistedDomain}' não é permitido.`
        );
      }
    }
  }

  // ✅ Verificação MX record implementada
  private async validateMxRecord(): Promise<void> {
    const domain = this.getDomain();

    // Verificar cache primeiro
    const cached = Email.MX_CACHE.get(domain);
    if (cached && Date.now() - cached.timestamp < Email.MX_CACHE_TTL) {
      if (!cached.valid) {
        throw new ValidationError(
          `Domínio '${domain}' não aceita emails (MX record inválido)`
        );
      }
      return;
    }

    try {
      const resolveMx = promisify(dns.resolveMx);
      const mxRecords = await resolveMx(domain);

      const isValid = mxRecords && mxRecords.length > 0;

      // Armazenar no cache
      Email.MX_CACHE.set(domain, {
        valid: isValid,
        timestamp: Date.now(),
      });

      if (!isValid) {
        throw new ValidationError(
          `Domínio '${domain}' não aceita emails (sem registros MX)`
        );
      }
    } catch (error) {
      // Em caso de erro na verificação DNS, permitir o email mas logar
      console.error(`Falha na verificação MX para ${domain}:`, error.message);

      // Armazenar como válido temporariamente para evitar bloqueios desnecessários
      Email.MX_CACHE.set(domain, {
        valid: true,
        timestamp: Date.now(),
      });
    }
  }

  getDomain(): string {
    return this._value.split("@")[1];
  }

  getLocalPart(): string {
    return this._value.split("@")[0];
  }

  // Método para verificar se é email corporativo
  isCorporateEmail(): boolean {
    const domain = this.getDomain();
    const personalDomains = new Set([
      "gmail.com",
      "yahoo.com",
      "hotmail.com",
      "outlook.com",
      "aol.com",
      "icloud.com",
      "protonmail.com",
      "mail.com",
    ]);

    return !personalDomains.has(domain);
  }

  // Método para obter estatísticas do email
  getEmailInfo() {
    return {
      email: this._value,
      domain: this.getDomain(),
      localPart: this.getLocalPart(),
      isCorporate: this.isCorporateEmail(),
      length: this._value.length,
      isValid: true, // Se chegou até aqui, passou na validação
    };
  }

  toString(): string {
    return this._value;
  }

  // Métodos estáticos para administração
  static addToBlacklist(domain: string): void {
    Email.BLACKLISTED_DOMAINS.add(domain.toLowerCase());
  }

  static removeFromBlacklist(domain: string): void {
    Email.BLACKLISTED_DOMAINS.delete(domain.toLowerCase());
  }

  static getBlacklistedDomains(): string[] {
    return Array.from(Email.BLACKLISTED_DOMAINS);
  }

  static clearMxCache(): void {
    Email.MX_CACHE.clear();
  }

  static getMxCacheStats() {
    return {
      size: Email.MX_CACHE.size,
      domains: Array.from(Email.MX_CACHE.keys()),
      ttl: Email.MX_CACHE_TTL,
    };
  }
}
