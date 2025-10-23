import { Injectable, Logger } from "@nestjs/common";
import { HybridUploadService } from "./hybrid-upload.service";
// import { LocalUploadService } from "./local-upload.service";
import { ImageValidationService } from "./image-validation.service";
import { UploadResult } from "./hybrid-upload.service";

export interface UploadRequest {
  file: Express.Multer.File;
  category: "profile" | "banner" | "post" | "community" | "chat";
  userId?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class UploadOrchestratorService {
  private readonly logger = new Logger(UploadOrchestratorService.name);

  constructor(
    private readonly hybridUploadService: HybridUploadService,
    // private readonly localUploadService: LocalUploadService,
    private readonly imageValidationService: ImageValidationService
  ) {}

  async uploadImage(request: UploadRequest): Promise<UploadResult> {
    const { file, category, userId, metadata } = request;

    this.logger.debug(`Iniciando upload de ${category} para usuário ${userId}`);

    // Validar e processar imagem baseado na categoria
    const processedFile = await this.processImageForCategory(file, category);

    // Realizar upload usando o serviço híbrido
    const result = await this.performUpload(processedFile, category);

    // Log do resultado
    this.logger.log(
      `Upload ${category} concluído: ${result.secure_url} (${result.provider})`
    );

    return result;
  }

  private async processImageForCategory(
    file: Express.Multer.File,
    category: string
  ): Promise<Express.Multer.File> {
    switch (category) {
      case "profile":
        const { processedBuffer: profileBuffer } =
          await this.imageValidationService.validateProfileImage(file);
        return { ...file, buffer: profileBuffer, size: profileBuffer.length };

      case "banner":
        const { processedBuffer: bannerBuffer } =
          await this.imageValidationService.validateBannerImage(file);
        return { ...file, buffer: bannerBuffer, size: bannerBuffer.length };

      case "post":
        const { processedBuffer: postBuffer } =
          await this.imageValidationService.validatePostImage(file);
        return { ...file, buffer: postBuffer, size: postBuffer.length };

      case "community":
        const { processedBuffer: communityBuffer } =
          await this.imageValidationService.validateCommunityImage(file);
        return {
          ...file,
          buffer: communityBuffer,
          size: communityBuffer.length,
        };

      case "chat":
        const { processedBuffer: chatBuffer } =
          await this.imageValidationService.validateChatImage(file);
        return { ...file, buffer: chatBuffer, size: chatBuffer.length };

      default:
        throw new Error(`Categoria de upload inválida: ${category}`);
    }
  }

  private async performUpload(
    file: Express.Multer.File,
    category: string
  ): Promise<UploadResult> {
    switch (category) {
      case "profile":
        return await this.hybridUploadService.uploadProfileImage(file);
        // const profileResult =
          // await this.localUploadService.uploadProfileImage(file);
        // return { ...profileResult, provider: "local" as const };
      case "banner":
        return await this.hybridUploadService.uploadBannerImage(file);
        // const bannerResult =
        //   await this.localUploadService.uploadBannerImage(file);
        // return { ...bannerResult, provider: "local" as const };
      case "post":
        return await this.hybridUploadService.uploadPostImage(file);
        // const postResult = await this.localUploadService.uploadImage(
        //   file,
        //   "posts"
        // );
        // return { ...postResult, provider: "local" as const };
      case "community":
        return await this.hybridUploadService.uploadCommunityImage(file);
        // const communityResult = await this.localUploadService.uploadImage(
        //   file,
        //   "communities"
        // );
        // return { ...communityResult, provider: "local" as const };
      case "chat":
        return await this.hybridUploadService.uploadChatImage(file);
        // const chatResult = await this.localUploadService.uploadImage(
        //   file,
        //   "chats"
        // );
        // return { ...chatResult, provider: "local" as const };
      default:
        throw new Error(`Categoria de upload inválida: ${category}`);
    }
  }

  async deleteImage(url: string, category?: string): Promise<void> {
    await this.hybridUploadService.deleteImage(url, category);
    // await this.localUploadService.deleteImage(url);
  }

  async bulkDeleteImages(urls: string[], category?: string): Promise<any> {
    return await this.hybridUploadService.bulkDeleteImages({
      urls,
      category,
    });
    // const results = [];
    // for (const url of urls) {
    //   try {
    //     await this.localUploadService.deleteImage(url);
    //     results.push({ url, success: true });
    //   } catch (error) {
    //     results.push({ url, success: false, error: error.message });
    //   }
    // }
    // return results;
  }

  getStorageStats(): Promise<any> {
    return this.hybridUploadService.getStorageStats();
    // return Promise.resolve({
    //   provider: "local",
    //   totalFiles: 0,
    //   totalSize: 0,
    //   message: "Local storage stats not implemented",
    // });
  }
}
