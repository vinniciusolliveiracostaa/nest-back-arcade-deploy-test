import { Injectable } from "@nestjs/common";
import {
  ImageUploadService,
  UploadResult,
} from "../../domain/services/image-upload.service";
import { HybridUploadService } from "../../../cloudinarys/infrastructure/services/hybrid-upload.service";
// import { LocalUploadService } from "../../../cloudinarys/infrastructure/services/local-upload.service";

@Injectable()
export class HybridImageUploadService implements ImageUploadService {
  constructor(
    private readonly hybridUploadService: HybridUploadService
    // private readonly localUploadService: LocalUploadService
  ) {}

  async uploadProfileImage(file: Express.Multer.File): Promise<UploadResult> {
    const result = await this.hybridUploadService.uploadProfileImage(file);
    // const result = await this.localUploadService.uploadProfileImage(file);
    return {
      secure_url: result.secure_url,
      public_id: undefined,
    };
  }

  async uploadBannerImage(file: Express.Multer.File): Promise<UploadResult> {
    const result = await this.hybridUploadService.uploadBannerImage(file);
    // const result = await this.localUploadService.uploadBannerImage(file);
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
