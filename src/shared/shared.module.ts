import { Module, Global } from '@nestjs/common'
import { CircuitBreakerService } from './infrastructure/services/circuit-breaker.service'
import { TokenCacheService } from './infrastructure/services/token-cache.service'
import { ErrorTrackingService } from './infrastructure/services/error-tracking.service'
import { IpRateLimiterService } from './infrastructure/services/ip-rate-limiter.service'
import { UnifiedUploadService } from '../modules/shared/infrastructure/services/unified-upload.service'
import { CacheService } from './infrastructure/services/cache.service'
import { CloudinarysModule } from '../modules/cloudinarys/cloudinarys.module'
import { ConfigService } from '@nestjs/config'
import { RedisModule } from './infrastructure/services/redis.module'

@Global()
@Module({
  imports: [CloudinarysModule, RedisModule],
  // imports: [CloudinarysModule],
  providers: [
    CircuitBreakerService,
    TokenCacheService,
    ErrorTrackingService,
    IpRateLimiterService,
    UnifiedUploadService,
    CacheService,
    ConfigService,
  ],
  exports: [
    CircuitBreakerService,
    TokenCacheService,
    ErrorTrackingService,
    IpRateLimiterService,
    UnifiedUploadService,
    CacheService,
    ConfigService,
  ],
})
export class SharedModule {}
