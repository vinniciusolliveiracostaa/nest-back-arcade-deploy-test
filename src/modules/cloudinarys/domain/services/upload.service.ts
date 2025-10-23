export interface UploadResult {
  secure_url: string;
  public_id?: string;
  provider: "cloudinary" | "r2" | "local";
  key?: string;
  filename?: string;
}

export interface UploadOptions {
  folder?: string;
  width?: number;
  height?: number;
  crop?: string;
  gravity?: string;
  quality?: string | number;
  format?: string;
}

export interface UploadService {
  uploadProfileImage(file: Express.Multer.File): Promise<UploadResult>;
  uploadBannerImage(file: Express.Multer.File): Promise<UploadResult>;
  uploadPostImage(file: Express.Multer.File): Promise<UploadResult>;
  uploadCommunityImage(file: Express.Multer.File): Promise<UploadResult>;
  uploadChatImage(file: Express.Multer.File): Promise<UploadResult>;
  deleteImage(url: string): Promise<void>;
}
