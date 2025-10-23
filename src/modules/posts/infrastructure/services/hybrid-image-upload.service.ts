import { Injectable } from "@nestjs/common";
import { HybridUploadService } from "../../../cloudinarys/infrastructure/services/hybrid-upload.service";
// import { LocalUploadService } from "../../../cloudinarys/infrastructure/services/local-upload.service";
import {
  ImageUploadService,
  UploadResult,
} from "../../domain/services/image-upload.service";

@Injectable()
export class HybridImageUploadService implements ImageUploadService {
  constructor(
    private readonly hybridUploadService: HybridUploadService
    // private readonly localUploadService: LocalUploadService
  ) {}

  async uploadPostImage(file: Express.Multer.File): Promise<UploadResult> {
    const result = await this.hybridUploadService.uploadPostImage(file);
    // const result = await this.localUploadService.uploadImage(file, "posts");
    return {
      secure_url: result.secure_url,
      public_id: undefined,
    };
  }

  async deleteImage(imageUrl: string): Promise<void> {
    await this.hybridUploadService.deleteImage(imageUrl);
    // await this.localUploadService.deleteImage(imageUrl);
  }
}
