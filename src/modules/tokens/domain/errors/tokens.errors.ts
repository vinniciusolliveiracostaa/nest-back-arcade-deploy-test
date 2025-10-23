import { DomainError } from "../../../../shared/domain/errors/domain.error";

export class InvalidTransactionAmountError extends DomainError {
  constructor(amount: number) {
    super(`Valor da transação inválido: ${amount}. Deve ser maior que zero`);
    this.name = "InvalidTransactionAmountError";
  }
}

export class InsufficientBalanceError extends DomainError {
  constructor(required: number, available: number) {
    super(
      `Saldo insuficiente. Necessário: ${required}, Disponível: ${available}`
    );
    this.name = "InsufficientBalanceError";
  }
}

export class TokenNotFoundError extends DomainError {
  constructor(tokenId: string) {
    super(`Token com ID ${tokenId} não encontrado`);
    this.name = "TokenNotFoundError";
  }
}

export class TransactionNotFoundError extends DomainError {
  constructor(transactionId: string) {
    super(`Transação com ID ${transactionId} não encontrada`);
    this.name = "TransactionNotFoundError";
  }
}

export class InvalidTokenOperationError extends DomainError {
  constructor(operation: string, reason: string) {
    super(`Operação de token inválida '${operation}': ${reason}`);
    this.name = "InvalidTokenOperationError";
  }
}

export class TokenTransferError extends DomainError {
  constructor(
    fromUser: string,
    toUser: string,
    amount: number,
    reason: string
  ) {
    super(
      `Erro na transferência de ${amount} tokens de ${fromUser} para ${toUser}: ${reason}`
    );
    this.name = "TokenTransferError";
  }
}
