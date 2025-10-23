import { BaseEntity } from "../../../../shared/domain/entities/base.entity";
import { InvalidTransactionAmountError } from "../errors/tokens.errors";

export enum TransactionType {
  EARN = "earn",
  SPEND = "spend",
  TRANSFER_IN = "transfer_in",
  TRANSFER_OUT = "transfer_out",
  REWARD = "reward",
  REFUND = "refund",
}

// ✅ Interfaces específicas implementadas para metadata
export interface BaseTransactionMetadata {
  source?: string;
  reference?: string;
  timestamp?: string;
}

export interface EarnMetadata extends BaseTransactionMetadata {
  postId?: string;
  communityId?: string;
  activityType?: "post_creation" | "comment" | "like" | "share";
}

export interface SpendMetadata extends BaseTransactionMetadata {
  itemId?: string;
  storeCategory?: string;
  purchaseType?: "item" | "upgrade" | "service";
  purchaseId?: string;
  spendId?: string;
  paymentMethod?: string;
}

export interface TransferMetadata extends BaseTransactionMetadata {
  fromUserId?: string;
  toUserId?: string;
  transferReason?: string;
}

export interface RewardMetadata extends BaseTransactionMetadata {
  achievementId?: string;
  questId?: string;
  rewardType?: "daily" | "weekly" | "milestone" | "special";
}

export interface RefundMetadata extends BaseTransactionMetadata {
  originalTransactionId?: string;
  refundReason?: string;
  processedBy?: string;
}

export type TransactionMetadata =
  | EarnMetadata
  | SpendMetadata
  | TransferMetadata
  | RewardMetadata
  | RefundMetadata;

export class Transaction extends BaseEntity {
  // ✅ Chaves permitidas por tipo de transação
  private static readonly ALLOWED_METADATA_KEYS: Record<
    TransactionType,
    string[]
  > = {
    [TransactionType.EARN]: [
      "source",
      "reference",
      "timestamp",
      "postId",
      "communityId",
      "activityType",
    ],
    [TransactionType.SPEND]: [
      "source",
      "reference",
      "timestamp",
      "itemId",
      "storeCategory",
      "purchaseType",
      "purchaseId",
      "spendId",
      "paymentMethod",
    ],
    [TransactionType.TRANSFER_IN]: [
      "source",
      "reference",
      "timestamp",
      "fromUserId",
      "toUserId",
      "transferReason",
    ],
    [TransactionType.TRANSFER_OUT]: [
      "source",
      "reference",
      "timestamp",
      "fromUserId",
      "toUserId",
      "transferReason",
    ],
    [TransactionType.REWARD]: [
      "source",
      "reference",
      "timestamp",
      "achievementId",
      "questId",
      "rewardType",
    ],
    [TransactionType.REFUND]: [
      "source",
      "reference",
      "timestamp",
      "originalTransactionId",
      "refundReason",
      "processedBy",
    ],
  };

  constructor(
    public readonly userId: string,
    public readonly amount: number,
    public readonly type: TransactionType,
    public readonly description: string,
    public readonly metadata?: TransactionMetadata,
    id?: string,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this.validateAmount();
    this.validateMetadata();
  }

  private validateAmount(): void {
    if (this.amount <= 0) {
      throw new InvalidTransactionAmountError(this.amount);
    }
  }

  // ✅ Validação de metadata implementada
  private validateMetadata(): void {
    if (!this.metadata) return;

    const allowedKeys = Transaction.ALLOWED_METADATA_KEYS[this.type];
    const metadataKeys = Object.keys(this.metadata);

    // Verificar se todas as chaves são permitidas para este tipo
    const invalidKeys = metadataKeys.filter(
      (key) => !allowedKeys.includes(key)
    );
    if (invalidKeys.length > 0) {
      throw new Error(
        `Chaves de metadata inválidas para transação tipo ${this.type}: ${invalidKeys.join(", ")}`
      );
    }

    // Validações específicas por tipo
    this.validateTypeSpecificMetadata();
  }

  private validateTypeSpecificMetadata(): void {
    if (!this.metadata) return;

    switch (this.type) {
      case TransactionType.EARN:
        this.validateEarnMetadata();
        break;
      case TransactionType.SPEND:
        this.validateSpendMetadata();
        break;
      case TransactionType.TRANSFER_IN:
      case TransactionType.TRANSFER_OUT:
        this.validateTransferMetadata();
        break;
      case TransactionType.REWARD:
        this.validateRewardMetadata();
        break;
      case TransactionType.REFUND:
        this.validateRefundMetadata();
        break;
    }
  }

  private validateEarnMetadata(): void {
    const earnMeta = this.metadata as EarnMetadata;
    if (
      earnMeta.activityType &&
      !["post_creation", "comment", "like", "share"].includes(
        earnMeta.activityType
      )
    ) {
      throw new Error("Tipo de atividade inválido para transação de ganho");
    }
  }

  private validateSpendMetadata(): void {
    const spendMeta = this.metadata as SpendMetadata;
    if (
      spendMeta.purchaseType &&
      !["item", "upgrade", "service"].includes(spendMeta.purchaseType)
    ) {
      throw new Error("Tipo de compra inválido para transação de gasto");
    }
  }

  private validateTransferMetadata(): void {
    const transferMeta = this.metadata as TransferMetadata;
    if (this.type === TransactionType.TRANSFER_OUT && !transferMeta.toUserId) {
      throw new Error("toUserId é obrigatório para transferências de saída");
    }
    if (this.type === TransactionType.TRANSFER_IN && !transferMeta.fromUserId) {
      throw new Error(
        "fromUserId é obrigatório para transferências de entrada"
      );
    }
  }

  private validateRewardMetadata(): void {
    const rewardMeta = this.metadata as RewardMetadata;
    if (
      rewardMeta.rewardType &&
      !["daily", "weekly", "milestone", "special"].includes(
        rewardMeta.rewardType
      )
    ) {
      throw new Error("Tipo de recompensa inválido");
    }
  }

  private validateRefundMetadata(): void {
    const refundMeta = this.metadata as RefundMetadata;
    if (!refundMeta.originalTransactionId) {
      throw new Error("originalTransactionId é obrigatório para reembolsos");
    }
  }

  static create(data: {
    userId: string;
    amount: number;
    type: TransactionType;
    description: string;
    metadata?: TransactionMetadata;
  }): Transaction {
    return new Transaction(
      data.userId,
      data.amount,
      data.type,
      data.description,
      data.metadata
    );
  }

  static restore(
    id: string,
    userId: string,
    amount: number,
    type: TransactionType,
    description: string,
    createdAt: Date,
    updatedAt?: Date,
    metadata?: TransactionMetadata
  ): Transaction {
    return new Transaction(
      userId,
      amount,
      type,
      description,
      metadata,
      id,
      createdAt,
      updatedAt
    );
  }

  equals(entity: BaseEntity): boolean {
    return entity instanceof Transaction && entity.id === this.id;
  }

  belongsToUser(userId: string): boolean {
    return this.userId === userId;
  }

  isEarn(): boolean {
    return this.type === TransactionType.EARN;
  }

  isSpend(): boolean {
    return this.type === TransactionType.SPEND;
  }

  isTransfer(): boolean {
    return (
      this.type === TransactionType.TRANSFER_IN ||
      this.type === TransactionType.TRANSFER_OUT
    );
  }

  isReward(): boolean {
    return this.type === TransactionType.REWARD;
  }

  isRefund(): boolean {
    return this.type === TransactionType.REFUND;
  }

  getSignedAmount(): number {
    // Positive for income, negative for outgoing
    switch (this.type) {
      case TransactionType.EARN:
      case TransactionType.TRANSFER_IN:
      case TransactionType.REWARD:
      case TransactionType.REFUND:
        return this.amount;
      case TransactionType.SPEND:
      case TransactionType.TRANSFER_OUT:
        return -this.amount;
      default:
        return this.amount;
    }
  }

  getTypeDisplayName(): string {
    const typeNames = {
      [TransactionType.EARN]: "Ganho",
      [TransactionType.SPEND]: "Gasto",
      [TransactionType.TRANSFER_IN]: "Transferência Recebida",
      [TransactionType.TRANSFER_OUT]: "Transferência Enviada",
      [TransactionType.REWARD]: "Recompensa",
      [TransactionType.REFUND]: "Reembolso",
    };
    return typeNames[this.type];
  }

  getFormattedAmount(): string {
    const sign = this.getSignedAmount() >= 0 ? "+" : "";
    return `${sign}${this.getSignedAmount()} tokens`;
  }

  hasMetadata(): boolean {
    return !!(this.metadata && Object.keys(this.metadata).length > 0);
  }

  // ✅ Type safety implementado com validação de chaves
  getMetadataValue<T = any>(key: string): T | undefined {
    const allowedKeys = Transaction.ALLOWED_METADATA_KEYS[this.type];

    if (!allowedKeys.includes(key)) {
      throw new Error(
        `Chave '${key}' não é permitida para transação tipo ${this.type}`
      );
    }

    return this.metadata?.[key] as T;
  }

  // Métodos helper específicos para metadata
  getEarnMetadata(): EarnMetadata | undefined {
    return this.isEarn() ? (this.metadata as EarnMetadata) : undefined;
  }

  getSpendMetadata(): SpendMetadata | undefined {
    return this.isSpend() ? (this.metadata as SpendMetadata) : undefined;
  }

  getTransferMetadata(): TransferMetadata | undefined {
    return this.isTransfer() ? (this.metadata as TransferMetadata) : undefined;
  }

  getRewardMetadata(): RewardMetadata | undefined {
    return this.isReward() ? (this.metadata as RewardMetadata) : undefined;
  }

  getRefundMetadata(): RefundMetadata | undefined {
    return this.isRefund() ? (this.metadata as RefundMetadata) : undefined;
  }
}
