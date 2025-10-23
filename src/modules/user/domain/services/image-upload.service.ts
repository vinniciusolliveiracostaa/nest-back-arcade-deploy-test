export interface UploadResult {
  secure_url: string;
  public_id?: string;
}

export interface ImageUploadService {
  uploadProfileImage(file: Express.Multer.File): Promise<UploadResult>;
  uploadBannerImage(file: Express.Multer.File): Promise<UploadResult>;
  deleteImage(imageUrl: string): Promise<void>;
}
