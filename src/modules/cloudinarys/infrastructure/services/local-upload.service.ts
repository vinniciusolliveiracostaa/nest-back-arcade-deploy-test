import { Injectable, Logger } from '@nestjs/common'
import { promises as fs } from 'fs'
import { join } from 'path'

export interface LocalUploadResult {
  secure_url: string
  filename: string
  provider: 'local'
}

@Injectable()
export class LocalUploadService {
  private readonly logger = new Logger(LocalUploadService.name)
  private readonly uploadDir =
    (process.env.LOCAL_UPLOAD_BASE_URL as string) + '/arcadebucket'

  async uploadImage(
    file: Express.Multer.File,
    folder: string = 'general',
  ): Promise<LocalUploadResult> {
    const folderPath = join(this.uploadDir, folder)

    // Criar diretório se não existir
    await fs.mkdir(folderPath, { recursive: true })

    // Gerar nome único para o arquivo
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const extension = file.originalname.split('.').pop()
    const filename = `${timestamp}-${randomString}.${extension}`
    const filePath = join(folderPath, filename)

    // Salvar arquivo
    await fs.writeFile(filePath, file.buffer)

    // Usar URL base correta para desenvolvimento e produção
    const baseUrl =
      process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`
    const secure_url = `${baseUrl}/uploads/${folder}/${filename}`

    this.logger.log(`Arquivo salvo localmente: ${secure_url}`)

    return {
      secure_url,
      filename,
      provider: 'local',
    }
  }

  async uploadProfileImage(
    file: Express.Multer.File,
  ): Promise<LocalUploadResult> {
    return this.uploadImage(file, 'usuarios/perfil')
  }

  async uploadBannerImage(
    file: Express.Multer.File,
  ): Promise<LocalUploadResult> {
    return this.uploadImage(file, 'usuarios/banner')
  }

  async deleteImage(url: string): Promise<void> {
    if (this.isLocalFile(url)) {
      try {
        // Extrair caminho do arquivo da URL
        const urlPath = new URL(url).pathname.replace('/uploads/', '')
        const filePath = join(this.uploadDir, urlPath)

        await fs.unlink(filePath)
        this.logger.log(`Arquivo local deletado: ${filePath}`)
      } catch (error) {
        this.logger.error(`Erro ao deletar arquivo local: ${error.message}`)
      }
    }
  }

  isLocalFile(url: string): boolean {
    // Verifica se é um arquivo local (não cloudinary ou r2)
    return !url.includes('cloudinary.com') && !url.includes('r2.cloudflare.com')
  }
}
