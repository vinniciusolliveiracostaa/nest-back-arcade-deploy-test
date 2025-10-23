import { Injectable, BadRequestException } from '@nestjs/common'
import sharp from 'sharp'

interface ImageValidationOptions {
  maxSize?: number // Em bytes
  maxWidth?: number
  maxHeight?: number
  allowedTypes?: string[]
  requireSquare?: boolean
}

interface ImageMetadata {
  width: number
  height: number
  format: string
  size: number
  aspectRatio: number
}

@Injectable()
export class ImageValidationService {
  private readonly DEFAULT_MAX_SIZE = 8 * 1024 * 1024 // 5MB
  private readonly DEFAULT_MAX_WIDTH = 2048
  private readonly DEFAULT_MAX_HEIGHT = 2048
  private readonly ALLOWED_TYPES = [
    'jpeg',
    'jpg',
    'png',
    'webp',
    'gif',
    'heic',
    'heif',
  ]

  async validateAndProcessImage(
    file: Express.Multer.File,
    options: ImageValidationOptions = {},
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    // Validação básica do arquivo
    this.validateFile(file)
    // Converter HEIC/HEIF (iOS) para JPEG para compatibilidade, considerando também extensão do arquivo
    if (
      file.mimetype.match(/image\/(heic|heif)/i) ||
      /\.(heic|heif)$/i.test(file.originalname)
    ) {
      try {
        const jpegBuffer = await sharp(file.buffer)
          .jpeg({ quality: 90, mozjpeg: true })
          .toBuffer()
        file.buffer = jpegBuffer
        file.size = jpegBuffer.length
        file.mimetype = 'image/jpeg'
        file.originalname = file.originalname.replace(
          /\.(heic|HEIC|heif|HEIF)$/,
          '.jpg',
        )
      } catch (error) {
        throw new BadRequestException(
          'Falha ao converter imagem HEIC/HEIF para JPEG',
        )
      }
    }
    // Configurações com defaults
    const config = {
      maxSize: options.maxSize || this.DEFAULT_MAX_SIZE,
      maxWidth: options.maxWidth || this.DEFAULT_MAX_WIDTH,
      maxHeight: options.maxHeight || this.DEFAULT_MAX_HEIGHT,
      allowedTypes: options.allowedTypes || this.ALLOWED_TYPES,
      requireSquare: options.requireSquare || false,
    }

    // Validar tamanho do arquivo
    this.validateFileSize(file, config.maxSize)

    // Validar tipo MIME
    this.validateMimeType(file, config.allowedTypes)

    // Processar imagem e obter metadados
    const { processedBuffer, metadata } = await this.processImage(
      file.buffer,
      config,
    )

    return { processedBuffer, metadata }
  }

  private validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo foi enviado')
    }

    if (!file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Arquivo está vazio')
    }

    if (!file.mimetype) {
      throw new BadRequestException('Tipo de arquivo não identificado')
    }
  }

  private validateFileSize(file: Express.Multer.File, maxSize: number): void {
    if (file.size > maxSize) {
      const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(2)
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2)
      throw new BadRequestException(
        `Arquivo muito grande. Tamanho: ${fileSizeMB}MB, máximo permitido: ${maxSizeMB}MB`,
      )
    }
  }

  private validateMimeType(
    file: Express.Multer.File,
    allowedTypes: string[],
  ): void {
    // Permitir todos os formatos de imagem: verificar mimetype ou extensão confiável
    if (
      !file.mimetype.startsWith('image/') &&
      !/\.(jpe?g|png|gif|webp|heic|heif)$/i.test(file.originalname)
    ) {
      throw new BadRequestException('Tipo de arquivo não suportado')
    }
  }

  private async processImage(
    buffer: Buffer,
    config: ImageValidationOptions & {
      maxWidth: number
      maxHeight: number
      requireSquare: boolean
    },
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    try {
      const image = sharp(buffer)
      const originalMetadata = await image.metadata()

      if (!originalMetadata.width || !originalMetadata.height) {
        throw new BadRequestException(
          'Não foi possível obter dimensões da imagem',
        )
      }

      // Validar dimensões originais
      if (
        originalMetadata.width > config.maxWidth ||
        originalMetadata.height > config.maxHeight
      ) {
        // Redimensionar mantendo proporção
        const resizedImage = image.resize(config.maxWidth, config.maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        })

        const processedBuffer = await resizedImage
          .jpeg({ quality: 85, mozjpeg: true }) // Compressão otimizada
          .toBuffer()

        const resizedMetadata = await sharp(processedBuffer).metadata()

        const metadata: ImageMetadata = {
          width: resizedMetadata.width!,
          height: resizedMetadata.height!,
          format: resizedMetadata.format!,
          size: processedBuffer.length,
          aspectRatio: resizedMetadata.width! / resizedMetadata.height!,
        }

        return { processedBuffer, metadata }
      }

      // Validar se é quadrada (se necessário)
      if (
        config.requireSquare &&
        originalMetadata.width !== originalMetadata.height
      ) {
        throw new BadRequestException(
          'A imagem deve ser quadrada (mesma largura e altura)',
        )
      }

      // Otimizar sem redimensionar
      const optimizedBuffer = await image
        .jpeg({ quality: 90, mozjpeg: true })
        .toBuffer()

      const metadata: ImageMetadata = {
        width: originalMetadata.width,
        height: originalMetadata.height,
        format: originalMetadata.format!,
        size: optimizedBuffer.length,
        aspectRatio: originalMetadata.width / originalMetadata.height,
      }

      return { processedBuffer: optimizedBuffer, metadata }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error
      }
      throw new BadRequestException(
        'Arquivo não é uma imagem válida ou está corrompido',
      )
    }
  }

  // Validações específicas por tipo de imagem
  validateProfileImage(
    file: Express.Multer.File,
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    return this.validateAndProcessImage(file, {
      maxSize: 4 * 1024 * 1024, // 2MB para perfil
      maxWidth: 1024,
      maxHeight: 1024,
      requireSquare: false, // Perfil deve ser quadrado
    })
  }

  validateBannerImage(
    file: Express.Multer.File,
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    return this.validateAndProcessImage(file, {
      maxSize: 3 * 1024 * 1024, // 3MB para banner
      maxWidth: 1920,
      maxHeight: 1080,
    })
  }

  validatePostImage(
    file: Express.Multer.File,
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    return this.validateAndProcessImage(file, {
      maxSize: 5 * 1024 * 1024, // 5MB para posts
      maxWidth: 1200,
      maxHeight: 1200,
    })
  }

  validateCommunityImage(
    file: Express.Multer.File,
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    return this.validateAndProcessImage(file, {
      maxSize: 2 * 1024 * 1024, // 2MB para comunidade
      maxWidth: 512,
      maxHeight: 512,
      requireSquare: true, // Logo da comunidade deve ser quadrada
    })
  }

  validateChatImage(
    file: Express.Multer.File,
  ): Promise<{ processedBuffer: Buffer; metadata: ImageMetadata }> {
    return this.validateAndProcessImage(file, {
      maxSize: 3 * 1024 * 1024, // 3MB para chat
      maxWidth: 800,
      maxHeight: 600,
    })
  }
}
