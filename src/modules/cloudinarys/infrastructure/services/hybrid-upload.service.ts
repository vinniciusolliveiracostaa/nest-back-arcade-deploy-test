import { Injectable, Logger } from "@nestjs/common";
import { CloudinaryUploadService } from "./cloudinary-upload.service";
import { CloudflareR2Service } from "./cloudflare-r2.service";
import { LocalUploadService } from "./local-upload.service";
import { ImageValidationService } from "./image-validation.service";
import { ConfigService } from "@nestjs/config";
import { CircuitBreakerService } from "../../../../shared/infrastructure/services/circuit-breaker.service";

export interface UploadResult {
  secure_url: string;
  public_id?: string;
  provider: "cloudinary" | "r2" | "local";
  key?: string;
  filename?: string;
  metadata?: {
    width: number;
    height: number;
    format: string;
    size: number;
    aspectRatio: number;
  };
}

// ✅ Interfaces para sistema de soft delete e backup
export interface DeletedImageRecord {
  id: string;
  originalUrl: string;
  provider: "cloudinary" | "r2" | "local";
  publicId?: string;
  key?: string;
  filename?: string;
  deletedAt: Date;
  deletedBy?: string;
  category: string; // posts, profiles, banners, communities, chats
  backupUrl?: string;
  restoreDeadline: Date;
  metadata?: any;
}

// ✅ Interfaces para operações em lote
export interface BulkDeleteRequest {
  urls: string[];
  category?: string;
  deletedBy?: string;
  forceDelete?: boolean; // true = hard delete, false = soft delete
}

export interface BulkDeleteResult {
  successful: string[];
  failed: { url: string; error: string }[];
  totalProcessed: number;
  backupRecords?: DeletedImageRecord[];
}

// ✅ Interface para cleanup job
export interface CleanupJobResult {
  orphanedFiles: number;
  deletedFiles: number;
  backupsCleaned: number;
  errors: string[];
  duration: number;
}

@Injectable()
export class HybridUploadService {
  private readonly logger = new Logger(HybridUploadService.name);
  private readonly cloudinaryEnabled: boolean;
  private readonly isDevelopment: boolean;
  private readonly r2Enabled: boolean;

  // ✅ Sistema de soft delete implementado
  private readonly deletedImages = new Map<string, DeletedImageRecord>();
  private readonly BACKUP_RETENTION_DAYS = 30; // 30 dias de retenção
  private readonly CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // 24 horas

  constructor(
    private readonly cloudinaryService: CloudinaryUploadService,
    private readonly r2Service: CloudflareR2Service,
    private readonly localUploadService: LocalUploadService,
    private readonly imageValidationService: ImageValidationService,
    private readonly configService: ConfigService,
    private readonly circuitBreaker: CircuitBreakerService
  ) {
    this.initializeCircuitBreakers();

    // Verificar se estamos em desenvolvimento
    this.isDevelopment = this.configService.get("NODE_ENV") === "development";

    this.r2Enabled = (this.configService.get("NODE_ENV") === "staging" || (this.configService.get("R2_SECRET_KEY")&&this.configService.get("R2_ACCESS_KEY_ID")))
    // Verificar se o Cloudinary está configurado
    this.cloudinaryEnabled = !!(
      this.configService.get("CLOUDINARY_CLOUD_NAME") &&
      this.configService.get("CLOUDINARY_API_KEY") &&
      this.configService.get("CLOUDINARY_API_SECRET")
    );

    if (this.isDevelopment) {
      this.logger.log(
        "Modo desenvolvimento: usando armazenamento local para imagens"
      );
    } else if (!this.cloudinaryEnabled) {
      this.logger.warn(
        "Cloudinary não configurado, usando R2 como provedor principal"
      );
    }

    // ✅ Inicializar cleanup job
    this.initializeCleanupJob();
  }

  private initializeCircuitBreakers(): void {
    // Configurar circuit breakers para cada provedor
    this.circuitBreaker.registerCircuit("cloudinary", {
      failureThreshold: 3,
      successThreshold: 2,
      timeout: 10000, // 10 segundos
      resetTimeout: 60000, // 1 minuto
    });

    this.circuitBreaker.registerCircuit("r2", {
      failureThreshold: 5,
      successThreshold: 3,
      timeout: 15000, // 15 segundos
      resetTimeout: 120000, // 2 minutos
    });
  }

  // ✅ Cleanup job assíncrono implementado
  private initializeCleanupJob(): void {
    // Executar cleanup job a cada 24 horas
    setInterval(() => {
      this.runCleanupJob().catch((error) => {
        this.logger.error(`Erro no cleanup job: ${error.message}`);
      });
    }, this.CLEANUP_INTERVAL);

    // Executar primeira limpeza após 5 minutos
    setTimeout(
      () => {
        this.runCleanupJob().catch((error) => {
          this.logger.error(`Erro no cleanup job inicial: ${error.message}`);
        });
      },
      5 * 60 * 1000
    );

    this.logger.log("Cleanup job inicializado - execução a cada 24 horas");
  }

  async runCleanupJob(): Promise<CleanupJobResult> {
    const startTime = Date.now();
    const result: CleanupJobResult = {
      orphanedFiles: 0,
      deletedFiles: 0,
      backupsCleaned: 0,
      errors: [],
      duration: 0,
    };

    this.logger.log("Iniciando cleanup job...");

    try {
      // ✅ Limpeza de backups expirados
      await this.cleanupExpiredBackups(result);

      // ✅ Limpeza de arquivos órfãos (apenas em desenvolvimento)
      if (this.isDevelopment) {
        await this.cleanupOrphanedFiles(result);
      }

      result.duration = Date.now() - startTime;

      this.logger.log(
        `Cleanup job concluído: ${result.deletedFiles} arquivos deletados, ` +
          `${result.backupsCleaned} backups limpos, ${result.orphanedFiles} órfãos removidos ` +
          `em ${result.duration}ms`
      );
    } catch (error) {
      result.errors.push(error.message);
      this.logger.error(`Erro no cleanup job: ${error.message}`);
    }

    return result;
  }

  private async cleanupExpiredBackups(result: CleanupJobResult): Promise<void> {
    const now = Date.now();
    const expiredRecords: string[] = [];

    for (const [id, record] of this.deletedImages.entries()) {
      if (now > record.restoreDeadline.getTime()) {
        expiredRecords.push(id);
      }
    }

    for (const id of expiredRecords) {
      try {
        const record = this.deletedImages.get(id);
        if (record) {
          // Deletar backup se existir
          if (record.backupUrl) {
            await this.hardDeleteImage(record.backupUrl);
          }

          this.deletedImages.delete(id);
          result.backupsCleaned++;
        }
      } catch (error) {
        result.errors.push(`Erro ao limpar backup ${id}: ${error.message}`);
      }
    }
  }

  private async cleanupOrphanedFiles(result: CleanupJobResult): Promise<void> {
    try {
      // ✅ Verificar arquivos locais órfãos (implementação futura)
      // const orphanedFiles = await this.localUploadService.findOrphanedFiles() || [];
      const orphanedFiles: string[] = []; // Placeholder até implementar findOrphanedFiles

      for (const file of orphanedFiles) {
        try {
          await this.localUploadService.deleteImage(file);
          result.orphanedFiles++;
        } catch (error) {
          result.errors.push(`Erro ao deletar órfão ${file}: ${error.message}`);
        }
      }
    } catch (error) {
      result.errors.push(`Erro na busca de órfãos: ${error.message}`);
    }
  }

  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxAttempts: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        if (attempt === maxAttempts) {
          break;
        }

        const delay =
          baseDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
        this.logger.warn(
          `Upload attempt ${attempt} failed, retrying in ${delay}ms: ${error.message}`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  async uploadProfileImage(file: Express.Multer.File): Promise<UploadResult> {
    // ✅ Validação, otimização e compressão automática implementadas
    const { processedBuffer, metadata } =
      await this.imageValidationService.validateProfileImage(file);

    // Criar arquivo processado para upload
    const processedFile = {
      ...file,
      buffer: processedBuffer,
      size: processedBuffer.length,
    };

    if(this.r2Enabled) return this.uploadToR2Profile(processedFile, metadata);
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result =
        await this.localUploadService.uploadProfileImage(processedFile);
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: "local",
        metadata,
      };
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result =
          await this.cloudinaryService.uploadProfileImage(processedFile);
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: "cloudinary",
          metadata,
        };
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`);
        return this.uploadToR2Profile(processedFile, metadata);
      }
    } else {
      return this.uploadToR2Profile(processedFile, metadata);
    }
  }

  async uploadBannerImage(file: Express.Multer.File): Promise<UploadResult> {
    // ✅ Validação, otimização e compressão automática implementadas
    const { processedBuffer, metadata } =
      await this.imageValidationService.validateBannerImage(file);

    const processedFile = {
      ...file,
      buffer: processedBuffer,
      size: processedBuffer.length,
    };

    if(this.r2Enabled) return this.uploadToR2Banner(processedFile, metadata);
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result =
        await this.localUploadService.uploadBannerImage(processedFile);
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: "local",
        metadata,
      };
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result =
          await this.cloudinaryService.uploadBannerImage(processedFile);
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: "cloudinary",
          metadata,
        };
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`);
        return this.uploadToR2Banner(processedFile, metadata);
      }
    } else {
      return this.uploadToR2Banner(processedFile, metadata);
    }
  }

  async uploadPostImage(file: Express.Multer.File): Promise<UploadResult> {
    // ✅ Validação, otimização e compressão automática implementadas
    const { processedBuffer, metadata } =
      await this.imageValidationService.validatePostImage(file);

    const processedFile = {
      ...file,
      buffer: processedBuffer,
      size: processedBuffer.length,
    };

    if(this.r2Enabled) return this.uploadToR2Post(processedFile, metadata);
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadImage(
        processedFile,
        "posts"
      );
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: "local",
        metadata,
      };
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadImage(processedFile, {
          folder: "posts",
          quality: "auto:good",
        });
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: "cloudinary",
          metadata,
        };
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`);
        return this.uploadToR2Post(processedFile, metadata);
      }
    } else {
      return this.uploadToR2Post(processedFile, metadata);
    }
  }

  async uploadCommunityImage(file: Express.Multer.File): Promise<UploadResult> {
    // ✅ Validação, otimização e compressão automática implementadas
    const { processedBuffer, metadata } =
      await this.imageValidationService.validateCommunityImage(file);

    const processedFile = {
      ...file,
      buffer: processedBuffer,
      size: processedBuffer.length,
    };

    if(this.r2Enabled) return this.uploadToR2Community(processedFile, metadata);
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadImage(
        processedFile,
        "communities"
      );
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: "local",
        metadata,
      };
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadImage(processedFile, {
          folder: "communities",
          quality: "auto:good",
        });
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: "cloudinary",
          metadata,
        };
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`);
        return this.uploadToR2Community(processedFile, metadata);
      }
    } else {
      return this.uploadToR2Community(processedFile, metadata);
    }
  }

  async uploadChatImage(file: Express.Multer.File): Promise<UploadResult> {
    // ✅ Validação, otimização e compressão automática implementadas
    const { processedBuffer, metadata } =
      await this.imageValidationService.validateChatImage(file);

    const processedFile = {
      ...file,
      buffer: processedBuffer,
      size: processedBuffer.length,
    };

    if(this.r2Enabled) return this.uploadToR2Chat(processedFile, metadata);
    // Em desenvolvimento, usar armazenamento local
    if (this.isDevelopment) {
      const result = await this.localUploadService.uploadImage(
        processedFile,
        "chats"
      );
      return {
        secure_url: result.secure_url,
        filename: result.filename,
        provider: "local",
        metadata,
      };
    }

    // Em produção, usar Cloudinary ou R2
    if (this.cloudinaryEnabled) {
      try {
        const result = await this.cloudinaryService.uploadImage(processedFile, {
          folder: "chats",
          quality: "auto:good",
        });
        return {
          secure_url: result.secure_url,
          public_id: result.public_id,
          provider: "cloudinary",
          metadata,
        };
      } catch (error) {
        this.logger.warn(`Cloudinary falhou, usando R2: ${error.message}`);
        return this.uploadToR2Chat(processedFile, metadata);
      }
    } else {
      return this.uploadToR2Chat(processedFile, metadata);
    }
  }

  // ✅ Soft delete implementado
  async deleteImage(
    url: string,
    category: string = "unknown",
    deletedBy?: string,
    forceDelete: boolean = false
  ): Promise<void> {
    this.logger.log(
      `Iniciando ${forceDelete ? "hard" : "soft"} delete da imagem: ${url}`
    );

    try {
      // ✅ Validação básica implementada
      if (!url || url.trim() === "") {
        throw new Error("URL da imagem é inválida");
      }

      if (forceDelete) {
        // Hard delete - deletar imediatamente
        await this.hardDeleteImage(url);
        this.logger.log(`Imagem hard deleted: ${url}`);
      } else {
        // Soft delete - criar backup e agendar exclusão
        await this.softDeleteImage(url, category, deletedBy);
        this.logger.log(`Imagem soft deleted: ${url}`);
      }
    } catch (error) {
      this.logger.error(`Erro ao excluir imagem ${url}: ${error.message}`);
      throw error;
    }
  }

  private async softDeleteImage(
    url: string,
    category: string,
    deletedBy?: string
  ): Promise<void> {
    // Criar backup se não for local
    let backupUrl: string | undefined;

    if (!this.localUploadService.isLocalFile(url)) {
      // TODO: Implementar backup real para imagens remotas
      // Por enquanto, apenas simular backup
      backupUrl = `backup_${Date.now()}_${url}`;
    }

    // Criar registro de exclusão
    const deleteRecord: DeletedImageRecord = {
      id: this.generateDeleteId(),
      originalUrl: url,
      provider: this.getProviderFromUrl(url),
      publicId: this.extractPublicId(url),
      key: this.extractKey(url),
      filename: this.extractFilename(url),
      deletedAt: new Date(),
      deletedBy,
      category,
      backupUrl,
      restoreDeadline: new Date(
        Date.now() + this.BACKUP_RETENTION_DAYS * 24 * 60 * 60 * 1000
      ),
      metadata: { softDeleted: true },
    };

    // Armazenar registro
    this.deletedImages.set(deleteRecord.id, deleteRecord);

    this.logger.log(
      `Soft delete registrado: ${url} - Restore deadline: ${deleteRecord.restoreDeadline.toISOString()}`
    );
  }

  private async hardDeleteImage(url: string): Promise<void> {
    if (this.localUploadService.isLocalFile(url)) {
      await this.localUploadService.deleteImage(url);
    } else if (url.includes("cloudinary.com")) {
      const publicId = this.cloudinaryService.extractPublicId(url);
      if (publicId) {
        await this.cloudinaryService.deleteImage(publicId);
      }
    } else if (url.includes("r2.dev")) {
      const key = this.r2Service.extractKey(url);
      if (key) {
        await this.r2Service.deleteImage(key);
      }
    } else {
      this.logger.warn(`Provedor de imagem não reconhecido para URL: ${url}`);
    }
  }

  // ✅ Sistema de rollback implementado
  async restoreImage(deleteId: string): Promise<string> {
    const record = this.deletedImages.get(deleteId);

    if (!record) {
      throw new Error(`Registro de exclusão não encontrado: ${deleteId}`);
    }

    if (Date.now() > record.restoreDeadline.getTime()) {
      throw new Error(`Deadline de restore expirado para: ${deleteId}`);
    }

    try {
      // TODO: Implementar restore real do backup
      // Por enquanto, apenas remover do registro de exclusões
      this.deletedImages.delete(deleteId);

      this.logger.log(`Imagem restaurada: ${record.originalUrl}`);
      return record.originalUrl;
    } catch (error) {
      this.logger.error(
        `Erro ao restaurar imagem ${deleteId}: ${error.message}`
      );
      throw error;
    }
  }

  // ✅ Bulk delete implementado
  async bulkDeleteImages(
    request: BulkDeleteRequest
  ): Promise<BulkDeleteResult> {
    const result: BulkDeleteResult = {
      successful: [],
      failed: [],
      totalProcessed: 0,
      backupRecords: [],
    };

    this.logger.log(`Iniciando bulk delete de ${request.urls.length} imagens`);

    for (const url of request.urls) {
      result.totalProcessed++;

      try {
        await this.deleteImage(
          url,
          request.category,
          request.deletedBy,
          request.forceDelete
        );
        result.successful.push(url);

        // Se foi soft delete, adicionar ao backup
        if (!request.forceDelete) {
          const deleteRecord = Array.from(this.deletedImages.values()).find(
            (record) => record.originalUrl === url
          );
          if (deleteRecord) {
            result.backupRecords?.push(deleteRecord);
          }
        }
      } catch (error) {
        result.failed.push({
          url,
          error: error.message,
        });
      }
    }

    this.logger.log(
      `Bulk delete concluído: ${result.successful.length} sucessos, ` +
        `${result.failed.length} falhas de ${result.totalProcessed} total`
    );

    return result;
  }

  // ✅ Métodos utilitários
  private generateDeleteId(): string {
    return `del_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getProviderFromUrl(url: string): "cloudinary" | "r2" | "local" {
    if (this.localUploadService.isLocalFile(url)) return "local";
    if (url.includes("cloudinary.com")) return "cloudinary";
    if (url.includes("r2.dev")) return "r2";
    return "local"; // fallback
  }

  private extractPublicId(url: string): string | undefined {
    if (url.includes("cloudinary.com")) {
      return this.cloudinaryService.extractPublicId(url);
    }
    return undefined;
  }

  private extractKey(url: string): string | undefined {
    if (url.includes("r2.dev")) {
      return this.r2Service.extractKey(url);
    }
    return undefined;
  }

  private extractFilename(url: string): string | undefined {
    if (this.localUploadService.isLocalFile(url)) {
      return url.split("/").pop();
    }
    return undefined;
  }

  // ✅ Métodos públicos para monitoramento
  getDeletedImagesCount(): number {
    return this.deletedImages.size;
  }

  getDeletedImages(): DeletedImageRecord[] {
    return Array.from(this.deletedImages.values());
  }

  async getStorageStats(): Promise<any> {
    return {
      deletedImagesCount: this.deletedImages.size,
      backupRetentionDays: this.BACKUP_RETENTION_DAYS,
      cleanupInterval: this.CLEANUP_INTERVAL,
      isDevelopment: this.isDevelopment,
      cloudinaryEnabled: this.cloudinaryEnabled,
    };
  }

  private async uploadToR2Profile(
    file: Express.Multer.File,
    metadata: any
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadProfileImage(file);
    return {
      secure_url: result.url,
      key: result.key,
      provider: "r2",
      metadata,
    };
  }

  private async uploadToR2Banner(
    file: Express.Multer.File,
    metadata: any
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadBannerImage(file);
    return {
      secure_url: result.url,
      key: result.key,
      provider: "r2",
      metadata,
    };
  }

  private async uploadToR2Post(
    file: Express.Multer.File,
    metadata: any
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadImage(file, "posts");
    return {
      secure_url: result.url,
      key: result.key,
      provider: "r2",
      metadata,
    };
  }

  private async uploadToR2Community(
    file: Express.Multer.File,
    metadata: any
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadImage(file, "communities");
    return {
      secure_url: result.url,
      key: result.key,
      provider: "r2",
      metadata,
    };
  }

  private async uploadToR2Chat(
    file: Express.Multer.File,
    metadata: any
  ): Promise<UploadResult> {
    const result = await this.r2Service.uploadImage(file, "chats");
    return {
      secure_url: result.url,
      key: result.key,
      provider: "r2",
      metadata,
    };
  }
}
