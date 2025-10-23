import { BaseEntity } from '../../../../shared/domain/entities/base.entity'
import { CommunityName } from '../value-objects/community-name.vo'
import { CommunityDescription } from '../value-objects/community-description.vo'
import {
  CommunityCategoryVO,
  CommunityCategory,
} from '../value-objects/community-category.vo'
import { ImageUrl } from '../../../../shared/domain/value-objects/image-url.vo'
import crypto from "crypto"

export interface CommunityStats {
  membersCount: number
  postsCount: number
}

export class Community extends BaseEntity {
  private constructor(
    id: string,
    private readonly _name: CommunityName,
    private readonly _createdByUserId: string,
    private readonly _category: CommunityCategoryVO,
    private readonly _description?: CommunityDescription,
    private readonly _imageUrl?: ImageUrl,
    private readonly _isPublic: boolean = true,
    private _stats?: CommunityStats,
    createdAt?: Date,
    updatedAt?: Date,
  ) {
    super(id, createdAt, updatedAt)
  }

  static create(
    name: string,
    category: string,
    createdByUserId: string,
    description?: string,
    options?: {
      id?: string
      isPrivate?: boolean
      maxMembers?: number
      imageUrl?: string
    },
  ): Community {
    const communityName = CommunityName.create(name)
    const communityCategory = CommunityCategoryVO.create(category)
    const communityDescription = description
      ? CommunityDescription.create(description)
      : undefined
    const image = options?.imageUrl
      ? ImageUrl.create(options.imageUrl)
      : undefined

    return new Community(
      options?.id || crypto.randomUUID(),
      communityName,
      createdByUserId, // createdByUserId temporário
      communityCategory,
      communityDescription,
      image,
      !(options?.isPrivate || false), // isPublic é oposto de isPrivate
    )
  }

  static restore(
    id: string,
    name: string,
    category: string,
    createdByUserId: string,
    description?: string,
    imageUrl?: string,
    isPrivate: boolean = false,
    membersCount: number = 0,
    createdAt?: Date,
    updatedAt?: Date,
  ): Community {
    const communityName = CommunityName.create(name)
    const communityCategory = CommunityCategoryVO.create(category)
    const communityDescription = description
      ? CommunityDescription.create(description)
      : undefined
    const image = imageUrl ? ImageUrl.create(imageUrl) : undefined

    const community = new Community(
      id,
      communityName,
      createdByUserId, // createdByUserId temporário
      communityCategory,
      communityDescription,
      image,
      !isPrivate, // isPublic é oposto de isPrivate
      { membersCount, postsCount: 0 }, // stats
      createdAt,
      updatedAt,
    )

    return community
  }

  // Getters
  get name(): string {
    return this._name.value
  }

  get displayName(): string {
    return this._name.displayValue
  }

  get createdByUserId(): string {
    return this._createdByUserId
  }

  get category(): string {
    return this._category.value
  }

  get description(): string | undefined {
    return this._description?.value
  }

  get imageUrl(): string | undefined {
    return this._imageUrl?.url
  }

  get isPublic(): boolean {
    return this._isPublic
  }

  get stats(): CommunityStats | undefined {
    return this._stats
  }

  get membersCount(): number {
    return this._stats?.membersCount || 0
  }

  get postsCount(): number {
    return this._stats?.postsCount || 0
  }

  // Methods
  updateStats(stats: CommunityStats): void {
    this._stats = stats
    this.updateTimestamp()
  }

  isOwnedBy(userId: string): boolean {
    return this._createdByUserId === userId
  }

  hasDescription(): boolean {
    return !!this._description && !!this._description.value
  }

  hasImage(): boolean {
    return !!this._imageUrl
  }

  canBeEditedBy(userId: string, userRole?: string): boolean {
    // Apenas o criador, admins e co-admins podem editar
    return (
      this.isOwnedBy(userId) ||
      userRole === 'ADMIN' ||
      userRole === 'CO_ADMIN' ||
      userRole === 'MODERATOR'
    )
  }

  canBeDeletedBy(userId: string, userRole?: string): boolean {
    // Apenas o criador pode deletar a comunidade
    return this.isOwnedBy(userId) || userRole === 'ADMIN'
  }

  canManageMembers(userId: string, userRole?: string): boolean {
    return (
      this.isOwnedBy(userId) || userRole === 'ADMIN' || userRole === 'CO_ADMIN'
    )
  }

  canModerateContent(userId: string, userRole?: string): boolean {
    return (
      this.isOwnedBy(userId) ||
      userRole === 'ADMIN' ||
      userRole === 'CO_ADMIN' ||
      userRole === 'MODERATOR'
    )
  }

  requiresApprovalToJoin(): boolean {
    return !this._isPublic
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Community)) {
      return false
    }
    return this.id === entity.id
  }
}
