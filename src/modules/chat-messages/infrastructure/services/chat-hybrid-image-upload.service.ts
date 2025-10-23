import { Injectable } from "@nestjs/common";
import {
  ChatImageUploadService,
  UploadResult,
} from "../../domain/services/chat-image-upload.service";
import { HybridUploadService } from "../../../cloudinarys/infrastructure/services/hybrid-upload.service";
// import { LocalUploadService } from "../../../cloudinarys/infrastructure/services/local-upload.service";

@Injectable()
export class ChatHybridImageUploadService implements ChatImageUploadService {
  constructor(
    private readonly hybridUploadService: HybridUploadService
    // private readonly localUploadService: LocalUploadService
  ) {}

  async uploadChatImage(file: Express.Multer.File): Promise<UploadResult> {
    const result = await this.hybridUploadService.uploadChatImage(file);
    return result
  }

  async deleteImage(imageUrl: string): Promise<void> {
    // await this.hybridUploadService.deleteImage(imageUrl);
    await this.hybridUploadService.deleteImage(imageUrl);
  }
}
