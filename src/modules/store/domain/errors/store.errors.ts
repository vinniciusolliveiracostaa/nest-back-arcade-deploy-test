import { DomainError } from "../../../../shared/domain/errors/domain.error";

interface InsufficientTokensContext {
  userId: string;
  itemId: string;
  itemName?: string;
  required: number;
  available: number;
}

export class InsufficientTokensError extends DomainError {
  public readonly suggestions: string[];
  public readonly context: InsufficientTokensContext;

  // ✅ Sugestões e contexto implementados
  constructor(context: InsufficientTokensContext) {
    const deficit = context.required - context.available;

    super(
      `Tokens insuficientes para comprar ${context.itemName || "item"}. ` +
        `Necessário: ${context.required}, Disponível: ${context.available}, ` +
        `Faltam: ${deficit} tokens`
    );

    this.name = "InsufficientTokensError";
    this.context = context;

    // ✅ Sugestões específicas de como obter tokens
    this.suggestions = [
      "Crie novos posts para ganhar tokens",
      "Participe das comunidades comentando e curtindo",
      "Complete desafios diários disponíveis",
      "Convide amigos para ganhar tokens de bônus",
      "Participe de eventos especiais da plataforma",
      `Você precisa de apenas ${deficit} tokens para comprar este item`,
    ];
  }

  getSuggestionsMessage(): string {
    return (
      "Como obter mais tokens:\n" +
      this.suggestions.map((s, i) => `${i + 1}. ${s}`).join("\n")
    );
  }

  getTrackingContext() {
    return {
      errorType: this.name,
      userId: this.context.userId,
      itemId: this.context.itemId,
      itemName: this.context.itemName,
      tokensRequired: this.context.required,
      tokensAvailable: this.context.available,
      tokensDeficit: this.context.required - this.context.available,
      timestamp: new Date().toISOString(),
    };
  }
}

export class ItemNotFoundError extends DomainError {
  constructor(itemId: string) {
    super(`Item com ID ${itemId} não encontrado`);
    this.name = "ItemNotFoundError";
  }
}

export class DuplicateItemNameError extends DomainError {
  constructor(itemName: string) {
    super(`Já existe um item com o nome: ${itemName}`);
    this.name = "DuplicateItemNameError";
  }
}

export class UserAlreadyOwnsItemError extends DomainError {
  constructor(userId: string, itemId: string) {
    super(`Usuário ${userId} já possui o item ${itemId}`);
    this.name = "UserAlreadyOwnsItemError";
  }
}

export class InvalidItemDataError extends DomainError {
  constructor(field: string, value: any) {
    super(`Dados inválidos para o item. Campo '${field}' com valor: ${value}`);
    this.name = "InvalidItemDataError";
  }
}

export class ItemPurchaseError extends DomainError {
  constructor(reason: string) {
    super(`Erro na compra do item: ${reason}`);
    this.name = "ItemPurchaseError";
  }
}
