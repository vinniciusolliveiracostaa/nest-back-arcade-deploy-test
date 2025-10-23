import { BaseEntity } from '../../../../shared/domain/entities/base.entity'
import crypto from "crypto"

export class Option extends BaseEntity {
  private constructor(
    id: string,
    private readonly _name: string,
    private readonly _pollId: string,
    private readonly _votes: number,
    createdAt?: Date,
    updatedAt?: Date,
  ) {
    super(id, createdAt, updatedAt)
  }

  static create(
    name: string,
    pollId: string,
    votes: number,
    id?: string,
  ): Option {
    return new Option(id || crypto.randomUUID(), name, pollId, votes)
  }

  static restore(
    id: string,
    name: string,
    pollId: string,
    votes: number,
    createdAt?: Date,
    updatedAt?: Date,
  ): Option {
    return new Option(id, name, pollId, votes, createdAt, updatedAt)
  }

  // Getters
  get name(): string {
    return this._name
  }
  get votes(): number {
    return this._votes
  }

  get pollId(): string {
    return this._pollId
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Option)) {
      return false
    }
    return this.id === entity.id
  }
}
