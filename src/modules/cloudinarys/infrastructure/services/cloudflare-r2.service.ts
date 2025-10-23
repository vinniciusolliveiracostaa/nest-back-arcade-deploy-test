import { Injectable, BadRequestException, Logger } from '@nestjs/common'
import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'

import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { ConfigService } from '@nestjs/config'
import sharp from 'sharp'
import {
  R2StorageService,
  R2UploadResult,
  R2UploadOptions,
} from '../../domain/services/r2-storage.service'

@Injectable()
export class CloudflareR2Service implements R2StorageService {
  private readonly logger = new Logger(CloudflareR2Service.name)
  private s3: S3Client
  private bucket = 'arcadebucket'
  private readonly configService: ConfigService
  private readonly baseUrl =
    'https://pub-934b78d0053e47c09556027126370bfb.r2.dev/arcadebucket' // URL pública do R2

  constructor(configService: ConfigService) {
    this.configService = configService
    this.s3 = new S3Client({
      region: 'auto',
      endpoint:
        'https://2be32296d80f45af1ba78ea9b962849e.r2.cloudflarestorage.com/arcadebucket',
      credentials: {
        accessKeyId: this.configService.get('R2_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.get('R2_SECRET_KEY'),
      },
    })
  }

  async listarEmojis(): Promise<string[]> {
    const command = new ListObjectsV2Command({
      Bucket: this.bucket,
      Prefix: 'emojis/',
    })

    const response = await this.s3.send(command)

    const urls = await Promise.all(
      (response.Contents || []).map(async (item) => {
        const getCommand = new GetObjectCommand({
          Bucket: this.bucket,
          Key: item.Key,
        })

        const signedUrl = await getSignedUrl(this.s3, getCommand, {
          expiresIn: 3600,
        })

        return signedUrl
      }),
    )
    return urls
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: string = 'usuarios',
    options: R2UploadOptions = {},
  ): Promise<R2UploadResult> {
    try {
      this.logger.log(
        `Iniciando upload R2: ${file.originalname} (${file.size} bytes) `,
      )

      // Processar imagem com Sharp se necessário
      let processedBuffer = file.buffer
      let contentType = file.mimetype

      if (options.width || options.height) {
        const sharpInstance = sharp(file.buffer)

        if (options.width && options.height) {
          sharpInstance.resize(options.width, options.height, {
            fit: 'cover',
            position: 'center',
          })
        }

        // Converter para WebP para melhor compressão
        processedBuffer = await sharpInstance.webp({ quality: 85 }).toBuffer()

        contentType = 'image/webp'
      }

      // Gerar nome único para o arquivo
      const timestamp = Date.now()
      const randomString = Math.random().toString(36).substring(2, 15)
      const extension =
        contentType === 'image/webp'
          ? 'webp'
          : file.originalname.split('.').pop()
      const key = `${folder}/${timestamp}-${randomString}.${extension}`

      // Upload para R2
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: processedBuffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000', // Cache por 1 ano
      })

      await this.s3.send(command)

      const url = `${this.baseUrl}/${key}`

      this.logger.log(`Upload R2 concluído: ${key}`)

      return {
        url,
        key,
        bucket: this.bucket,
        provider: 'r2',
      }
    } catch (error) {
      this.logger.error(`Erro no upload R2: ${error.message}`, error.stack)
      throw new BadRequestException(
        `Erro ao fazer upload da imagem: ${error.message}`,
      )
    }
  }

  async uploadProfileImage(file: Express.Multer.File): Promise<R2UploadResult> {
    return this.uploadImage(file, 'usuarios/perfil', {
      width: 400,
      height: 400,
    })
  }

  async uploadBannerImage(file: Express.Multer.File): Promise<R2UploadResult> {
    return this.uploadImage(file, 'usuarios/banner', {
      width: 1200,
      height: 400,
    })
  }

  async deleteImage(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      })

      await this.s3.send(command)
      this.logger.log(`Imagem deletada do R2: ${key}`)
    } catch (error) {
      this.logger.error(`Erro ao deletar imagem do R2: ${error.message}`)
      throw new BadRequestException(`Erro ao deletar imagem: ${error.message}`)
    }
  }

  // Extrair key de uma URL do R2
  extractKey(url: string): string | null {
    try {
      const urlObj = new URL(url)
      return urlObj.pathname.substring(1) // Remove a barra inicial
    } catch (error) {
      this.logger.warn(`Não foi possível extrair key da URL: ${url}`)
      return null
    }
  }
}
