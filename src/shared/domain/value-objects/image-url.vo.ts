import { BaseValueObject } from './base-value-object'
import { DomainError } from '../errors/domain.error'

export class ImageUrlValidationError extends DomainError {
  constructor(url: string, issue: string) {
    super(`URL de imagem inválida '${url}': ${issue}`)
    this.name = 'ImageUrlValidationError'
  }
}

export class InvalidUrlFormatError extends DomainError {
  constructor(url: string) {
    super(`Formato de URL inválido: ${url}`)
    this.name = 'InvalidUrlFormatError'
  }
}

export class UnsupportedImageFormatError extends DomainError {
  constructor(url: string, supportedFormats: string[]) {
    super(
      `Formato de imagem não suportado para '${url}'. Formatos suportados: ${supportedFormats.join(', ')}`,
    )
    this.name = 'UnsupportedImageFormatError'
  }
}

export class EmptyValueObjectError extends DomainError {
  constructor(valueObjectName: string) {
    super(`${valueObjectName} não pode estar vazio`)
    this.name = 'EmptyValueObjectError'
  }
}

export class ImageUrl extends BaseValueObject<string> {
  private static readonly SUPPORTED_FORMATS = [
    '.jpg',
    '.jpeg',
    '.png',
    '.gif',
    '.webp',
    '.svg',
    '.bmp',
    '.avif',
  ]

  private static readonly MAX_URL_LENGTH = 2048

  constructor(value: string) {
    super(value)
  }

  protected validate(): void {
    if (!this.value || this.value.trim().length === 0) {
      throw new EmptyValueObjectError('ImageUrl')
    }

    if (this.value.length > ImageUrl.MAX_URL_LENGTH) {
      throw new ImageUrlValidationError(
        this.value,
        `não pode exceder ${ImageUrl.MAX_URL_LENGTH} caracteres`,
      )
    }

    // Validate URL format
    try {
      new URL(this.value)
    } catch {
      throw new InvalidUrlFormatError(this.value)
    }

    // Validate image format
    if (!this.isValidImageUrl()) {
      throw new UnsupportedImageFormatError(
        this.value,
        ImageUrl.SUPPORTED_FORMATS,
      )
    }
  }

  private isValidImageUrl(): boolean {
    const url = this.value.toLowerCase()

    // Check if URL ends with a supported image format
    const hasValidExtension = ImageUrl.SUPPORTED_FORMATS.some((format) =>
      url.includes(format),
    )

    // Check for common image hosting patterns (cloudinary, s3, etc.)
    const hasImageHostPattern =
      /\.(jpg|jpeg|png|gif|webp|svg|bmp|avif)(\?|$)/i.test(url) ||
      url.includes('cloudinary.com') ||
      url.includes('s3.amazonaws.com') ||
      url.includes('blob.core.windows.net') ||
      url.includes('storage.googleapis.com') ||
      url.includes('/images/') ||
      url.includes('/uploads/')

    return hasValidExtension || hasImageHostPattern
  }

  static create(url: string): ImageUrl {
    return new ImageUrl(url.trim())
  }

  static createOptional(url?: string): ImageUrl | null {
    if (!url || url.trim().length === 0) {
      return null
    }
    return ImageUrl.create(url)
  }

  static fromCloudinary(publicId: string, transformations?: string): ImageUrl {
    const baseUrl = 'https://res.cloudinary.com'
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'demo'

    let url = `${baseUrl}/${cloudName}/image/upload`
    if (transformations) {
      url += `/${transformations}`
    }
    url += `/${publicId}`

    return new ImageUrl(url)
  }

  static fromS3(bucket: string, key: string, region?: string): ImageUrl {
    const awsRegion = region || 'us-east-1'
    const url = `https://${bucket}.s3.${awsRegion}.amazonaws.com/${key}`
    return new ImageUrl(url)
  }

  get url(): string {
    return this.value
  }

  get domain(): string {
    try {
      return new URL(this.value).hostname
    } catch {
      return ''
    }
  }

  get filename(): string {
    try {
      const url = new URL(this.value)
      const pathname = url.pathname
      return pathname.substring(pathname.lastIndexOf('/') + 1)
    } catch {
      return ''
    }
  }

  get extension(): string {
    const filename = this.filename
    const lastDotIndex = filename.lastIndexOf('.')
    return lastDotIndex > 0 ? filename.substring(lastDotIndex) : ''
  }

  isCloudinary(): boolean {
    return this.value.includes('cloudinary.com')
  }

  isS3(): boolean {
    return (
      this.value.includes('s3.amazonaws.com') || this.value.includes('.s3.')
    )
  }

  isLocal(): boolean {
    return (
      this.value.startsWith('/') ||
      this.value.includes('localhost') ||
      this.value.includes('127.0.0.1')
    )
  }

  isSecure(): boolean {
    return this.value.startsWith('https://')
  }

  withTransformation(transformation: string): ImageUrl {
    if (!this.isCloudinary()) {
      return this // Return as-is for non-Cloudinary URLs
    }

    const url = this.value
    const uploadIndex = url.indexOf('/upload/')
    if (uploadIndex === -1) {
      return this
    }

    const beforeUpload = url.substring(0, uploadIndex + 8)
    const afterUpload = url.substring(uploadIndex + 8)

    return new ImageUrl(`${beforeUpload}${transformation}/${afterUpload}`)
  }

  withSize(width: number, height?: number): ImageUrl {
    const sizeTransform = height
      ? `w_${width},h_${height},c_fill`
      : `w_${width}`
    return this.withTransformation(sizeTransform)
  }

  withQuality(quality: number): ImageUrl {
    return this.withTransformation(`q_${quality}`)
  }

  asThumbnail(): ImageUrl {
    return this.withSize(150, 150).withQuality(80)
  }

  asPreview(): ImageUrl {
    return this.withSize(400, 300).withQuality(90)
  }

  toHttps(): ImageUrl {
    if (this.value.startsWith('http://')) {
      return new ImageUrl(this.value.replace('http://', 'https://'))
    }
    return this
  }

  static getSupportedFormats(): string[] {
    return [...ImageUrl.SUPPORTED_FORMATS]
  }

  static getMaxUrlLength(): number {
    return ImageUrl.MAX_URL_LENGTH
  }
}
