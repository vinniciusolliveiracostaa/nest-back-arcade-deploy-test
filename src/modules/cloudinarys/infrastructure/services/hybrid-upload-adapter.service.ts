import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  UploadService,
  UploadResult,
} from '../../domain/services/upload.service'

// Importações dos serviços externos
import { CloudinaryUploadService } from './cloudinary-upload.service'
import { CloudflareR2Service } from './cloudflare-r2.service'
import { LocalUploadService } from './local-upload.service'

@Injectable()
export class HybridUploadAdapterService implements UploadService {
  private readonly logger = new Logger(HybridUploadAdapterService.name)
  private readonly cloudinaryEnabled: boolean
  private readonly isDevelopment: boolean
  private readonly r2Enabled: boolean
  constructor(
    private readonly cloudinaryService: CloudinaryUploadService,
    private readonly r2Service: CloudflareR2Service,
    private readonly localUploadService: LocalUploadService,
    private readonly configService: ConfigService,
  ) {
    // Verificar se estamos em desenvolvimento
    this.isDevelopment = this.configService.get('NODE_ENV') === 'development'
    this.r2Enabled =
      this.configService.get('NODE_ENV') === 'staging' ||
      (this.configService.get('R2_SECRET_KEY') &&
        this.configService.get('R2_ACCESS_KEY_ID'))
    // Verificar se o Cloudinary está configurado
    this.cloudinaryEnabled = !!(
      this.configService.get('CLOUDINARY_CLOUD_NAME') &&
      this.configService.get('CLOUDINARY_API_KEY') &&
      this.configService.get('CLOUDINARY_API_SECRET')
    )

    if (this.isDevelopment) {
      this.logger.log(
        'Modo desenvolvimento: usando armazenamento local para imagens',
      )
    } else if (!this.cloudinaryEnabled) {
      this.logger.warn(
        'Cloudinary não configurado, usando R2 como provedor principal',
      )
    }
  }

  async uploadProfileImage(file: Express.Multer.File): Promise<UploadResult> {
    // Em staging, usando R2
    if (this.r2Enabled) {
      try {
        return this.uploadToR2Profile(file)
      } catch (error) {
        this.logger.error(`R2 Falhou ${error.message}`)
      }
    }
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadProfileImage(file)
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: 'local',
      }
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadProfileImage(file)
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: 'cloudinary',
        }
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`)
        return this.uploadToR2Profile(file)
      }
    } else {
      return this.uploadToR2Profile(file)
    }
  }

  async uploadBannerImage(file: Express.Multer.File): Promise<UploadResult> {
    // Em desenvolvimento, usar armazenamento local
    if (this.r2Enabled) {
      const result = await this.uploadToR2Banner(file)
      return result
    }
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadBannerImage(file)
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: 'local',
      }
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadBannerImage(file)
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: 'cloudinary',
        }
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`)
        return this.uploadToR2Banner(file)
      }
    } else {
      return this.uploadToR2Banner(file)
    }
  }

  async uploadPostImage(file: Express.Multer.File): Promise<UploadResult> {
    if (this.r2Enabled) {
      return this.uploadToR2Post(file)
    }
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadImage(file, 'posts')
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: 'local',
      }
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadImage(file, {
          folder: 'posts',
          quality: 'auto:good',
        })
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: 'cloudinary',
        }
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`)
        return this.uploadToR2Post(file)
      }
    } else {
      return this.uploadToR2Post(file)
    }
  }

  async uploadCommunityImage(file: Express.Multer.File): Promise<UploadResult> {
    if (this.r2Enabled) {
      return this.uploadToR2Community(file)
    }
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadImage(
        file,
        'communities',
      )
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: 'local',
      }
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadImage(file, {
          folder: 'communities',
          quality: 'auto:good',
        })
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: 'cloudinary',
        }
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`)
        return this.uploadToR2Community(file)
      }
    } else {
      return this.uploadToR2Community(file)
    }
  }

  async uploadChatImage(file: Express.Multer.File): Promise<UploadResult> {
    if (this.r2Enabled) {
      return this.uploadToR2Chat(file)
    }

    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadImage(file, 'chats')
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: 'local',
      }
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadImage(file, {
          folder: 'chats',
          quality: 'auto:good',
        })
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: 'cloudinary',
        }
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`)
        return this.uploadToR2Chat(file)
      }
    } else {
      return this.uploadToR2Chat(file)
    }
  }

  async deleteImage(url: string): Promise<void> {
    if (this.r2Enabled) {
      // É uma imagem do R2
      const key = this.r2Service.extractKey(url)
      if (key) {
        await this.r2Service.deleteImage(key)
      }
    }
    if (this.localUploadService.isLocalFile(url)) {
      // É uma imagem local
      await this.localUploadService.deleteImage(url)
    } else if (url.includes('cloudinary.com')) {
      // É uma imagem do Cloudinary
      const publicId = this.cloudinaryService.extractPublicId(url)
      if (publicId) {
        await this.cloudinaryService.deleteImage(publicId)
      }
    } else if (url.includes('r2.dev')) {
      // É uma imagem do R2
      const key = this.r2Service.extractKey(url)
      if (key) {
        await this.r2Service.deleteImage(key)
      }
    }
  }

  private async uploadToR2Profile(
    file: Express.Multer.File,
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadProfileImage(file)
    return {
      secure_url: result.url,
      key: result.key,
      provider: 'r2',
    }
  }

  private async uploadToR2Banner(
    file: Express.Multer.File,
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadBannerImage(file)
    return {
      secure_url: result.url,
      key: result.key,
      provider: 'r2',
    }
  }

  private async uploadToR2Post(
    file: Express.Multer.File,
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadImage(file, 'posts')
    return {
      secure_url: result.url,
      key: result.key,
      provider: 'r2',
    }
  }

  private async uploadToR2Community(
    file: Express.Multer.File,
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadImage(file, 'communities')
    return {
      secure_url: result.url,
      key: result.key,
      provider: 'r2',
    }
  }

  private async uploadToR2Chat(
    file: Express.Multer.File,
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadImage(file, 'chats')
    return {
      secure_url: result.url,
      key: result.key,
      provider: 'r2',
    }
  }
}
