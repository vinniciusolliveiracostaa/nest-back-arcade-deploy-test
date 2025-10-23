import { Module, Global, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";

@Global()
@Module({
  providers: [
    {
      provide: "REDIS",
      useFactory: async (configService: ConfigService) => {
        const logger = new Logger("RedisModule");
        const redisUrl =
          configService.get<string>("REDIS_URL") || "redis://redis:6379";

        logger.log(`Attempting to connect to Redis at: ${redisUrl}`);

        try {
          const redis = new Redis(redisUrl, {
            enableReadyCheck: false,
            maxRetriesPerRequest: 3,
            lazyConnect: true,
            connectTimeout: 5000,
            commandTimeout: 3000,
            keepAlive: 30000,
            family: 4,
            db: 0,
          });

          redis.on("connect", () => {
            logger.log("Redis connected successfully");
          });

          redis.on("error", (error) => {
            logger.error(`Redis connection error: ${error.message}`);
          });

          redis.on("ready", () => {
            logger.log("Redis is ready to accept commands");
          });

          redis.on("close", () => {
            logger.warn("Redis connection closed");
          });

          redis.on("reconnecting", () => {
            logger.log("Redis reconnecting...");
          });

          // Testar conexão
          await redis.ping();
          logger.log("Redis connection test successful");

          return redis;
        } catch (error) {
          logger.warn(
            `Redis connection failed: ${error.message}. Using in-memory cache fallback.`
          );
          return null;
        }
      },
      inject: [ConfigService],
    },
  ],
  exports: ["REDIS"],
})
export class RedisModule {}
