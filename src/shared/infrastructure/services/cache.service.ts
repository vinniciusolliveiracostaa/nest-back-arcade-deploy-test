import { Injectable, Inject, Logger, Optional } from "@nestjs/common";
import { Redis } from "ioredis";

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly inMemoryCache = new Map<
    string,
    { data: any; expiresAt: number }
  >();

  constructor(@Optional() @Inject("REDIS") private redis?: Redis) {
    if (!this.redis) {
      this.logger.warn("Redis not available, using in-memory cache fallback");
    }
  }

  // Cache de overview de chats diretos
  async getChatOverview(userId: string) {
    try {
      const key = `chat:overview:${userId}`;

      if (this.redis) {
        const cached = await this.redis.get(key);
        return cached ? JSON.parse(cached) : null;
      } else {
        // Fallback para cache em memória
        const cached = this.inMemoryCache.get(key);
        if (cached && cached.expiresAt > Date.now()) {
          return cached.data;
        }
        return null;
      }
    } catch (error) {
      this.logger.warn(`Cache get error for chat overview: ${error.message}`);
      return null;
    }
  }

  async setChatOverview(userId: string, data: any, ttl = 300) {
    try {
      const key = `chat:overview:${userId}`;

      if (this.redis) {
        await this.redis.setex(key, ttl, JSON.stringify(data));
      } else {
        // Fallback para cache em memória
        const expiresAt = Date.now() + ttl * 1000;
        this.inMemoryCache.set(key, { data, expiresAt });
      }
    } catch (error) {
      this.logger.warn(`Cache set error for chat overview: ${error.message}`);
    }
  }

  async invalidateChatOverview(userId: string) {
    try {
      const key = `chat:overview:${userId}`;

      if (this.redis) {
        await this.redis.del(key);
      } else {
        // Fallback para cache em memória
        this.inMemoryCache.delete(key);
      }
    } catch (error) {
      this.logger.warn(
        `Cache invalidation error for chat overview: ${error.message}`
      );
    }
  }

  // Cache de mensagens
  async getMessages(userId: string, otherUserId: string, page: number) {
    try {
      const key = `messages:${userId}:${otherUserId}:${page}`;

      if (this.redis) {
        const cached = await this.redis.get(key);
        return cached ? JSON.parse(cached) : null;
      } else {
        // Fallback para cache em memória
        const cached = this.inMemoryCache.get(key);
        if (cached && cached.expiresAt > Date.now()) {
          return cached.data;
        }
        return null;
      }
    } catch (error) {
      this.logger.warn(`Cache get error for messages: ${error.message}`);
      return null;
    }
  }

  async setMessages(
    userId: string,
    otherUserId: string,
    page: number,
    data: any
  ) {
    try {
      const key = `messages:${userId}:${otherUserId}:${page}`;

      if (this.redis) {
        await this.redis.setex(key, 180, JSON.stringify(data)); // 3 min TTL
      } else {
        // Fallback para cache em memória
        const expiresAt = Date.now() + 180 * 1000; // 3 min TTL
        this.inMemoryCache.set(key, { data, expiresAt });
      }
    } catch (error) {
      this.logger.warn(`Cache set error for messages: ${error.message}`);
    }
  }

  async invalidateMessages(userId: string, otherUserId: string) {
    try {
      // Invalidar cache de mensagens para ambos os lados da conversa
      const pattern1 = `messages:${userId}:${otherUserId}:*`;
      const pattern2 = `messages:${otherUserId}:${userId}:*`;

      if (this.redis) {
        const keys1 = await this.redis.keys(pattern1);
        const keys2 = await this.redis.keys(pattern2);

        const allKeys = [...keys1, ...keys2];

        if (allKeys.length > 0) {
          await this.redis.del(...allKeys);
        }
      } else {
        // Fallback para cache em memória
        for (const [key] of this.inMemoryCache.entries()) {
          if (
            key.startsWith(`messages:${userId}:${otherUserId}:`) ||
            key.startsWith(`messages:${otherUserId}:${userId}:`)
          ) {
            this.inMemoryCache.delete(key);
          }
        }
      }
    } catch (error) {
      this.logger.warn(
        `Cache invalidation error for messages: ${error.message}`
      );
    }
  }

  // Cache de contadores de mensagens não lidas
  async getUnreadCount(userId: string, otherUserId: string) {
    try {
      const key = `unread:${userId}:${otherUserId}`;

      if (this.redis) {
        const count = await this.redis.get(key);
        return count ? parseInt(count) : null;
      } else {
        // Fallback para cache em memória
        const cached = this.inMemoryCache.get(key);
        if (cached && cached.expiresAt > Date.now()) {
          return cached.data;
        }
        return null;
      }
    } catch (error) {
      this.logger.warn(`Cache get error for unread count: ${error.message}`);
      return null;
    }
  }

  async setUnreadCount(userId: string, otherUserId: string, count: number) {
    try {
      const key = `unread:${userId}:${otherUserId}`;

      if (this.redis) {
        await this.redis.set(key, count.toString());
      } else {
        // Fallback para cache em memória
        const expiresAt = Date.now() + 3600 * 1000; // 1 hora TTL
        this.inMemoryCache.set(key, { data: count, expiresAt });
      }
    } catch (error) {
      this.logger.warn(`Cache set error for unread count: ${error.message}`);
    }
  }

  async incrementUnreadCount(userId: string, otherUserId: string) {
    try {
      const key = `unread:${userId}:${otherUserId}`;

      if (this.redis) {
        return await this.redis.incr(key);
      } else {
        // Fallback para cache em memória
        const cached = this.inMemoryCache.get(key);
        const currentCount =
          cached && cached.expiresAt > Date.now() ? cached.data : 0;
        const newCount = currentCount + 1;
        const expiresAt = Date.now() + 3600 * 1000; // 1 hora TTL
        this.inMemoryCache.set(key, { data: newCount, expiresAt });
        return newCount;
      }
    } catch (error) {
      this.logger.warn(
        `Cache increment error for unread count: ${error.message}`
      );
      return null;
    }
  }

  async resetUnreadCount(userId: string, otherUserId: string) {
    try {
      const key = `unread:${userId}:${otherUserId}`;

      if (this.redis) {
        await this.redis.set(key, "0");
      } else {
        // Fallback para cache em memória
        const expiresAt = Date.now() + 3600 * 1000; // 1 hora TTL
        this.inMemoryCache.set(key, { data: 0, expiresAt });
      }
    } catch (error) {
      this.logger.warn(`Cache reset error for unread count: ${error.message}`);
    }
  }

  // Método para limpar todo o cache de chat de um usuário
  async clearUserChatCache(userId: string) {
    try {
      const patterns = [
        `chat:overview:${userId}`,
        `messages:${userId}:*`,
        `messages:*:${userId}:*`,
        `unread:${userId}:*`,
        `unread:*:${userId}`,
      ];

      if (this.redis) {
        for (const pattern of patterns) {
          const keys = await this.redis.keys(pattern);
          if (keys.length > 0) {
            await this.redis.del(...keys);
          }
        }
      } else {
        // Fallback para cache em memória
        for (const [key] of this.inMemoryCache.entries()) {
          for (const pattern of patterns) {
            const regexPattern = pattern.replace(/\*/g, ".*");
            if (new RegExp(`^${regexPattern}$`).test(key)) {
              this.inMemoryCache.delete(key);
              break;
            }
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Cache clear error for user: ${error.message}`);
    }
  }

  // Método para limpar cache expirado em memória
  private cleanupExpiredCache(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, value] of this.inMemoryCache.entries()) {
      if (value.expiresAt <= now) {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach((key) => this.inMemoryCache.delete(key));

    if (expiredKeys.length > 0) {
      this.logger.debug(
        `Cleaned up ${expiredKeys.length} expired cache entries`
      );
    }
  }

  // Método para obter estatísticas do cache
  getCacheStats() {
    if (this.redis) {
      return { type: "redis", available: true };
    } else {
      this.cleanupExpiredCache();
      return {
        type: "memory",
        available: true,
        size: this.inMemoryCache.size,
      };
    }
  }
}
