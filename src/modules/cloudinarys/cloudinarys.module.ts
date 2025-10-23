import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

// Infrastructure Layer
import { CloudinaryUploadService } from './infrastructure/services/cloudinary-upload.service'
import { HybridUploadAdapterService } from './infrastructure/services/hybrid-upload-adapter.service'
import { HybridUploadService } from './infrastructure/services/hybrid-upload.service'
import { LocalUploadService } from './infrastructure/services/local-upload.service'
import { CloudflareR2Service } from './infrastructure/services/cloudflare-r2.service'
import { ImageValidationService } from './infrastructure/services/image-validation.service'
import { UploadOrchestratorService } from './infrastructure/services/upload-orchestrator.service'
import { UploadCleanupService } from './infrastructure/services/upload-cleanup.service'

// Domain Tokens
import {
  UPLOAD_SERVICE_TOKEN,
  CLOUDINARY_SERVICE_TOKEN,
} from './domain/repositories/tokens'

// Cloudinary v2 SDK para compatibilidade com código legado
import { v2 as cloudinary } from 'cloudinary'

@Module({
  imports: [ConfigModule],
  providers: [
    // Configuração do Cloudinary
    {
      provide: 'CLOUDINARY',
      useFactory: async () => {
        cloudinary.config({
          cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
          api_key: process.env.CLOUDINARY_API_KEY,
          api_secret: process.env.CLOUDINARY_API_SECRET,
        })
        return cloudinary
      },
    },

    // Novos serviços seguindo Clean Architecture
    {
      provide: CLOUDINARY_SERVICE_TOKEN,
      useClass: CloudinaryUploadService,
    },
    {
      provide: UPLOAD_SERVICE_TOKEN,
      useClass: HybridUploadService, // Temporariamente usando LocalUploadService
    },

    // Serviços refatorados
    UploadOrchestratorService,
    UploadCleanupService,

    // Serviços para compatibilidade total
    CloudinaryUploadService,
    LocalUploadService,
    HybridUploadService, // Comentado temporariamente
    CloudflareR2Service,
    ImageValidationService,
    HybridUploadAdapterService,
  ],
  exports: [
    // Novos tokens para Clean Architecture
    UPLOAD_SERVICE_TOKEN,
    CLOUDINARY_SERVICE_TOKEN,

    // Serviços refatorados
    UploadOrchestratorService,
    UploadCleanupService,

    // Compatibilidade com services originais
    HybridUploadService, // Comentado temporariamente
    CloudinaryUploadService,
    LocalUploadService,
    CloudflareR2Service,
    ImageValidationService,
    HybridUploadAdapterService,
    'CLOUDINARY',
  ],
})
export class CloudinarysModule {}
