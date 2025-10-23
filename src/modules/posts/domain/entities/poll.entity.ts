import { BaseEntity } from '../../../../shared/domain/entities/base.entity'
import { Option } from './option.entity'
export interface OptionsContent {
  id?: string
  name: string
  votes: number
}
import crypto from "crypto"

export class Poll extends BaseEntity {
  private constructor(
    id: string,
    private readonly _options: Option[],
    private readonly _votes: Vote[],
    private readonly _multi_choice: boolean,
    private readonly _postId: string,
    createdAt?: Date,
    updatedAt?: Date,
  ) {
    super(id, createdAt, updatedAt)
  }

  static create(
    optionsContent: OptionsContent[],
    multi_choice: boolean,
    postId: string,
    id?: string,
  ): Poll {
    const pollId = crypto.randomUUID()
    const mappedOptions = optionsContent.map((opt) =>
      Option.create(opt.name, (postId = id || pollId), 0),
    )
    return new Poll(id || pollId, mappedOptions, [], multi_choice, postId)
  }

  static restore(
    id: string,
    multi_choice: boolean,
    postId: string,
    votes: any[],
    optionsNames?: OptionsContent[],
    createdAt?: Date,
    updatedAt?: Date,
  ): Poll {
    const optionsArray = Array.isArray(optionsNames) ? optionsNames : []
    const votesArray = Array.isArray(votes) ? votes : []

    return new Poll(
      id,
      optionsArray?.map((o) => Option.restore(o.id, o.name, id, o.votes)) || [],
      votesArray?.map((vote) =>
        Vote.restore(
          vote.id,
          vote.user_id,
          vote.post_id,
          vote.poll_id,
          vote.option_id,
        ),
      ) || [],
      multi_choice,
      postId,
      createdAt,
      updatedAt,
    )
  }

  // Getters
  get postId(): string {
    return this._postId
  }
  get multi_choice(): boolean {
    return this._multi_choice
  }
  get options(): Option[] {
    return this._options
  }
  get votes(): Vote[] {
    return this._votes
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Poll)) {
      return false
    }
    return this.id === entity.id
  }
}

export class Vote extends BaseEntity {
  private constructor(
    id: string,
    private readonly _userId: string,
    private readonly _postId: string,
    private readonly _pollId: string,
    private readonly _optionId: string,
    createdAt?: Date,
    updatedAt?: Date,
  ) {
    super(id, createdAt, updatedAt)
  }

  static create(
    userId: string,
    _postId: string,
    _pollId: string,
    _optionId: string,
    id?: string,
  ): Vote {
    return new Vote(
      id || crypto.randomUUID(),
      userId,
      _postId,
      _pollId,
      _optionId,
    )
  }

  static restore(
    id: string,
    userId: string,
    postId: string,
    pollId: string,
    optionId: string,
    createdAt?: Date,
    updatedAt?: Date,
  ): Vote {
    return new Vote(id, userId, postId, pollId, optionId, createdAt, updatedAt)
  }

  // Getters
  get userId(): string {
    return this._userId
  }

  get postId(): string {
    return this._postId
  }
  get pollId(): string {
    return this._pollId
  }
  get optionId(): string {
    return this._optionId
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Vote)) {
      return false
    }
    return this.id === entity.id
  }
}
