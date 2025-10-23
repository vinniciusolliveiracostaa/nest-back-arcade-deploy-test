export interface UploadResult {
  secure_url: string;
  public_id?: string;
  provider: "cloudinary" | "r2" | "local";
}

export interface ChatImageUploadService {
  uploadChatImage(file: Express.Multer.File): Promise<UploadResult>;
  deleteImage(imageUrl: string): Promise<void>;
}
