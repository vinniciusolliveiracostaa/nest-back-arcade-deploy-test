import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { type UploadApiResponse, v2 as cloudinary } from "cloudinary";
import * as streamifier from "streamifier";
import { UploadOptions } from "../../domain/services/upload.service";

@Injectable()
export class CloudinaryUploadService {
  private readonly logger = new Logger(CloudinaryUploadService.name);

  // Tipos de arquivo permitidos
  private readonly allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  // Tamanho máximo: 8MB
  private readonly maxFileSize = 8 * 1024 * 1024;

  async uploadImage(
    file: Express.Multer.File,
    options: UploadOptions = {}
  ): Promise<UploadApiResponse> {
    if (!file) {
      throw new BadRequestException("Arquivo de imagem não encontrado.");
    }

    // Validar tipo de arquivo
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de arquivo não permitido. Tipos aceitos: ${this.allowedMimeTypes.join(", ")}`
      );
    }

    // Validar tamanho do arquivo
    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `O arquivo deve ter no máximo ${this.maxFileSize / (1024 * 1024)}MB.`
      );
    }

    // Configurações padrão para upload
    const uploadConfig = {
      folder: options.folder || "usuarios",
      resource_type: "image" as const,
      quality: options.quality || "auto:good",
      fetch_format: "auto",
      flags: "progressive",
      ...options,
    };

    this.logger.log(
      `Iniciando upload de imagem: ${file.originalname} (${file.size} bytes)`
    );

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        uploadConfig,
        (error, result) => {
          if (error) {
            this.logger.error(`Erro no upload: ${error.message}`, error.stack);
            return reject(
              new BadRequestException(`Erro ao enviar imagem: ${error.message}`)
            );
          }

          this.logger.log(`Upload concluído: ${result.public_id}`);
          resolve(result);
        }
      );

      streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
  }

  async uploadProfileImage(
    file: Express.Multer.File
  ): Promise<UploadApiResponse> {
    return this.uploadImage(file, {
      folder: "usuarios/perfil",
      width: 400,
      height: 400,
      crop: "fill",
      gravity: "face",
      quality: "auto:good",
    });
  }

  async uploadBannerImage(
    file: Express.Multer.File
  ): Promise<UploadApiResponse> {
    return this.uploadImage(file, {
      folder: "usuarios/banner",
      width: 1200,
      height: 400,
      crop: "fill",
      quality: "auto:good",
    });
  }

  async deleteImage(publicId: string): Promise<any> {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      this.logger.log(`Imagem deletada: ${publicId}`);
      return result;
    } catch (error) {
      this.logger.error(`Erro ao deletar imagem ${publicId}: ${error.message}`);
      throw new BadRequestException(`Erro ao deletar imagem: ${error.message}`);
    }
  }

  // Extrair public_id de uma URL do Cloudinary
  extractPublicId(url: string): string | null {
    try {
      const regex = /\/v\d+\/(.+)\./;
      const match = url.match(regex);
      return match ? match[1] : null;
    } catch (error) {
      this.logger.warn(`Não foi possível extrair public_id da URL: ${url}`);
      return null;
    }
  }
}
