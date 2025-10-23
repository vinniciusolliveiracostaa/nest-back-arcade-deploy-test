import { Injectable, Logger } from "@nestjs/common";
import { UploadOrchestratorService } from "../../../cloudinarys/infrastructure/services/upload-orchestrator.service";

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

export interface UploadRequest {
  file: Express.Multer.File;
  category: "profile" | "banner" | "post" | "community" | "chat";
  userId?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class UnifiedUploadService {
  private readonly logger = new Logger(UnifiedUploadService.name);

  constructor(private readonly uploadOrchestrator: UploadOrchestratorService) {}

  async uploadProfileImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult> {
    return await this.uploadOrchestrator.uploadImage({
      file,
      category: "profile",
      userId,
    });
  }

  async uploadBannerImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult> {
    return await this.uploadOrchestrator.uploadImage({
      file,
      category: "banner",
      userId,
    });
  }

  async uploadPostImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult> {
    return await this.uploadOrchestrator.uploadImage({
      file,
      category: "post",
      userId,
    });
  }

  async uploadCommunityImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult> {
    return await this.uploadOrchestrator.uploadImage({
      file,
      category: "community",
      userId,
    });
  }

  async uploadChatImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult> {
    return await this.uploadOrchestrator.uploadImage({
      file,
      category: "chat",
      userId,
    });
  }

  async deleteImage(url: string, category?: string): Promise<void> {
    await this.uploadOrchestrator.deleteImage(url, category);
  }

  async bulkDeleteImages(urls: string[], category?: string): Promise<any> {
    return await this.uploadOrchestrator.bulkDeleteImages(urls, category);
  }

  async getStorageStats(): Promise<any> {
    return await this.uploadOrchestrator.getStorageStats();
  }

  // Método genérico para upload customizado
  async uploadImage(request: UploadRequest): Promise<UploadResult> {
    return await this.uploadOrchestrator.uploadImage(request);
  }
}
