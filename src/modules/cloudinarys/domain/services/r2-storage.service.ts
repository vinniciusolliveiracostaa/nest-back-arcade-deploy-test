export interface R2UploadResult {
  url: string;
  key: string;
  bucket: string;
  secure_url?:string
  provider:'r2'
}

export interface R2UploadOptions {
  width?: number;
  height?: number;
}

export interface R2StorageService {
  uploadImage(
    file: Express.Multer.File,
    folder?: string,
    options?: R2UploadOptions
  ): Promise<R2UploadResult>;
  uploadProfileImage(file: Express.Multer.File): Promise<R2UploadResult>;
  uploadBannerImage(file: Express.Multer.File): Promise<R2UploadResult>;
  deleteImage(key: string): Promise<void>;
  extractKey(url: string): string | null;
  listarEmojis(): Promise<string[]>;
}
