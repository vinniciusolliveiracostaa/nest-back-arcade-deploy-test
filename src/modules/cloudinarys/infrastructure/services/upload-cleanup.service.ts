import { Injectable, Logger } from "@nestjs/common";
import {
  HybridUploadService,
} from "./hybrid-upload.service";
import { LocalUploadService } from "./local-upload.service";

export interface DeletedImageRecord {
  id: string;
  url: string;
  category?: string;
  backupUrl?: string;
  restoreDeadline: Date;
}

export interface CleanupJobResult {
  orphanedFiles: number;
  deletedFiles: number;
  backupsCleaned: number;
  errors: string[];
  duration: number;
}

@Injectable()
export class UploadCleanupService {
  private readonly logger = new Logger(UploadCleanupService.name);
  private readonly BACKUP_RETENTION_DAYS = 30;
  private readonly CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // 24 horas

  constructor(private readonly localUploadService: LocalUploadService,private readonly hybridUploadService: HybridUploadService) {
    this.initializeCleanupJob();
  }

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
      // Limpeza de backups expirados
      await this.cleanupExpiredBackups(result);

      // Limpeza de arquivos órfãos (apenas em desenvolvimento)
      if (process.env.NODE_ENV === "development") {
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
    const deletedImages = this.hybridUploadService.getDeletedImages();
    const expiredRecords: string[] = [];

    for (const record of deletedImages) {
      if (now > record.restoreDeadline.getTime()) {
        expiredRecords.push(record.id);
      }
    }

    for (const id of expiredRecords) {
      try {
        const record = deletedImages.find((r) => r.id === id);
        if (record) {
          // Deletar backup se existir
          if (record.backupUrl) {
            await this.hybridUploadService.deleteImage(
              record.backupUrl,
              record.category,
              undefined,
              true
            );
          }
          result.backupsCleaned++;
        }
      } catch (error) {
        result.errors.push(`Erro ao limpar backup ${id}: ${error.message}`);
      }
    }

    // Implementação simplificada para local storage
    this.logger.debug("Cleanup de backups não implementado para local storage");
    result.backupsCleaned = 0;
  }

  private async cleanupOrphanedFiles(result: CleanupJobResult): Promise<void> {
    // Implementação para limpeza de arquivos órfãos
    // Esta funcionalidade seria implementada baseada na lógica de negócio específica
    this.logger.debug("Limpeza de arquivos órfãos não implementada");
  }

  async getCleanupStats(): Promise<any> {
    const deletedImages = this.hybridUploadService.getDeletedImages();
    const now = Date.now();

    const expiredCount = deletedImages.filter(
      (record) => now > record.restoreDeadline.getTime()
    ).length;

    return {
      totalDeletedImages: 0,
      expiredBackups: 0,
      backupRetentionDays: this.BACKUP_RETENTION_DAYS,
      cleanupInterval: this.CLEANUP_INTERVAL,
      nextCleanup: new Date(Date.now() + this.CLEANUP_INTERVAL),
      message: "Local storage cleanup stats not implemented",
    };
  }

  async forceCleanup(): Promise<CleanupJobResult> {
    this.logger.warn("Forçando execução do cleanup job...");
    return await this.runCleanupJob();
  }
}
