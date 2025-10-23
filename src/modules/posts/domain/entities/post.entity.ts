import { BaseEntity } from '../../../../shared/domain/entities/base.entity'
import { PostContent, TextColor, ImageUrl } from '../value-objects'
import { PostType } from '../enums/post-type.enum'
import { TextAlign } from '../enums/text-align.enum'
import { OptionsContent, Poll, Vote } from './poll.entity'

// Função robusta para gerar UUID sem dependência externa
function generateUUID(): string {
  // Usar crypto.randomUUID() se disponível (Node.js >= 14.17.0)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  // Fallback para implementação manual
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// Função para validar se URL é segura (evitar open redirect)
function isValidBaseUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url)
    // Permitir apenas HTTP/HTTPS e verificar se não é localhost em produção
    const isValidProtocol = ['http:', 'https:'].includes(parsedUrl.protocol)
    const isNotLocalhost =
      process.env.NODE_ENV !== 'production' ||
      !['localhost', '127.0.0.1', '::1'].includes(parsedUrl.hostname)
    return isValidProtocol && isNotLocalhost
  } catch {
    return false
  }
}

export interface PostStats {
  likeCount: number
  commentCount: number
  isLiked: boolean
}
export interface PollContent {
  id?: string
  multi: boolean
  options: OptionsContent[]
  votes?: Vote[]
}
export class Post extends BaseEntity {
  private constructor(
    id: string,
    private readonly _content: PostContent,
    private readonly _userId: string,
    private readonly _poll?: Poll,
    private readonly _communityId?: string,
    private readonly _image?: ImageUrl,
    private readonly _textColor?: TextColor,
    private readonly _textAlign?: TextAlign,
    private readonly _isItalic?: boolean,
    private _stats?: PostStats,
    createdAt?: Date,
    updatedAt?: Date,
  ) {
    super(id, createdAt, updatedAt)
  }

  static create(
    title: string,
    body: string,
    userId: string,
    pollContent?: PollContent,
    options?: {
      id?: string
      communityId?: string
      image?: string
      textColor?: string
      textAlign?: string
      isItalic?: boolean
    },
  ): Post {
    const uuid = options?.id || generateUUID()
    // Validações de entrada
    if (!userId || userId.trim() === '') {
      throw new Error('UserId é obrigatório')
    }

    const content = PostContent.create({ title, body })
    const image = options?.image ? ImageUrl.create(options.image) : undefined
    const textColor = options?.textColor
      ? TextColor.create(options.textColor)
      : undefined

    let textAlign: TextAlign | undefined
    if (
      options?.textAlign &&
      Object.values(TextAlign).includes(options.textAlign as TextAlign)
    ) {
      textAlign = options.textAlign as TextAlign
    }
    let poll
    if (pollContent) {
      poll = Poll.create(pollContent.options, pollContent.multi, uuid)
    }
    return new Post(
      uuid, // UUID robusto sem dependência externa
      content,
      userId,
      poll,
      options?.communityId,
      image,
      textColor,
      textAlign,
      options?.isItalic,
    )
  }

  static restore(
    id: string,
    title: string,
    body: string,
    userId: string,
    communityId?: string,
    image?: string,
    textColor?: string,
    textAlign?: string,
    isItalic?: boolean,
    pollContent?: Poll,
    stats?: PostStats,
    createdAt?: Date,
    updatedAt?: Date,
  ): Post {
    const content = PostContent.create({ title, body })
    const imageUrl = image ? ImageUrl.create(image) : undefined
    const color = textColor ? TextColor.create(textColor) : undefined
    const poll = pollContent
    let align: TextAlign | undefined
    if (
      textAlign &&
      Object.values(TextAlign).includes(textAlign as TextAlign)
    ) {
      align = textAlign as TextAlign
    }

    const post = new Post(
      id,
      content,
      userId,
      poll,
      communityId,
      imageUrl,
      color,
      align,
      isItalic,
      stats,
      createdAt,
      updatedAt,
    )

    return post
  }

  // Getters
  get content(): PostContent {
    return this._content
  }

  get poll(): Poll {
    return this._poll
  }

  get title(): string {
    return this._content.title
  }

  get body(): string {
    return this._content.body
  }

  get userId(): string {
    return this._userId
  }

  get communityId(): string | undefined {
    return this._communityId
  }

  get image(): ImageUrl | undefined {
    return this._image
  }

  get imageUrl(): string | undefined {
    return this._image?.url
  }

  get textColor(): TextColor | undefined {
    return this._textColor
  }

  get textColorValue(): string | undefined {
    return this._textColor?.value
  }

  get textAlign(): TextAlign | undefined {
    return this._textAlign
  }

  get isItalic(): boolean {
    return this._isItalic || false
  }

  get postType(): PostType {
    if (this._image) {
      return PostType.IMAGE
    }
    if (this._content.hasTitle || this._content.hasBody) {
      return PostType.TEXT
    }
    return PostType.UNDEFINED
  }

  get stats(): PostStats | undefined {
    return this._stats
  }

  get likeCount(): number {
    return this._stats?.likeCount || 0
  }

  get commentCount(): number {
    return this._stats?.commentCount || 0
  }

  get isLiked(): boolean {
    return this._stats?.isLiked || false
  }

  // Methods
  updateStats(stats: PostStats): void {
    this._stats = stats
    this.updateTimestamp()
  }

  isOwnedBy(userId: string): boolean {
    return this._userId === userId
  }

  belongsToCommunity(communityId: string): boolean {
    return this._communityId === communityId
  }

  hasImage(): boolean {
    return !!this._image
  }

  hasTextStyling(): boolean {
    return !!this._textColor || !!this._textAlign || this._isItalic
  }

  canBeEditedBy(userId: string): boolean {
    return this.isOwnedBy(userId)
  }

  canBeDeletedBy(userId: string): boolean {
    return this.isOwnedBy(userId)
  }

  updateContent(title?: string, body?: string): void {
    if (title !== undefined || body !== undefined) {
      const newTitle = title !== undefined ? title : this._content.title
      const newBody = body !== undefined ? body : this._content.body

      // Criar novo PostContent com os valores atualizados
      const newContent = PostContent.create({ title: newTitle, body: newBody })
      ;(this as any)._content = newContent
      this.updateTimestamp()
    }
  }

  updateStyling(
    textColor?: string,
    textAlign?: string,
    isItalic?: boolean,
  ): void {
    if (textColor !== undefined) {
      ;(this as any)._textColor = textColor
        ? TextColor.create(textColor)
        : undefined
    }

    if (textAlign !== undefined) {
      let align: TextAlign | undefined
      if (
        textAlign &&
        Object.values(TextAlign).includes(textAlign as TextAlign)
      ) {
        align = textAlign as TextAlign
      }
      ;(this as any)._textAlign = align
    }

    if (isItalic !== undefined) {
      ;(this as any)._isItalic = isItalic
    }

    this.updateTimestamp()
  }

  updateImage(imageUrl?: string): void {
    ;(this as any)._image = imageUrl ? ImageUrl.create(imageUrl) : undefined
    this.updateTimestamp()
  }

  getShareableLink(baseUrl: string): string {
    // Validar baseUrl para evitar open redirect
    if (!isValidBaseUrl(baseUrl)) {
      throw new Error('URL base inválida para compartilhamento')
    }

    return `${baseUrl}/post-detail?postId=${this.id}`
  }

  equals(entity: BaseEntity): boolean {
    if (!(entity instanceof Post)) {
      return false
    }
    return this.id === entity.id
  }
}
