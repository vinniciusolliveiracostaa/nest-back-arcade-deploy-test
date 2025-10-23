import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../../../prisma/prisma.service";
// import { CacheService } from "../../../../shared/infrastructure/services/cache.service";

@Injectable()
export class ChatOverviewService {
  private readonly logger = new Logger(ChatOverviewService.name);

  constructor(
    private readonly prisma: PrismaService,
    // private readonly cacheService: CacheService
  ) {}

  async execute(userId: string) {
    try {
      // Tentar obter do cache primeiro
      // let overview = await this.cacheService.getChatOverview(userId);

      // if (!overview) {
        // Query RAW otimizada para melhor performance
        const result = await this.prisma.$queryRaw`
  WITH conversation_users AS (
    SELECT DISTINCT
      CASE 
        WHEN "sender_id" = ${userId} THEN "receiver_id" 
        ELSE "sender_id" 
      END as other_user_id
    FROM messages 
    WHERE "sender_id" = ${userId} OR "receiver_id" = ${userId}
  ),
  latest_messages AS (
    SELECT DISTINCT ON (other_user_id)
      other_user_id,
      content as last_message_content,
      "image_url" as last_message_image,
      "created_at" as last_message_at,
      "sender_id" as last_sender_id
    FROM (
      SELECT
        CASE 
          WHEN "sender_id" = ${userId} THEN "receiver_id" 
          ELSE "sender_id" 
        END as other_user_id,
        content,
        "image_url",
        "created_at",
        "sender_id"
      FROM messages
      WHERE "sender_id" = ${userId} OR "receiver_id" = ${userId}
    ) sub
    ORDER BY other_user_id, "created_at" DESC
  ),
  unread_counts AS (
    SELECT 
      "sender_id" as other_user_id,
      COUNT(*)::integer as unread_count
    FROM messages 
    WHERE "receiver_id" = ${userId} AND "is_read" = false
    GROUP BY "sender_id"
  )
  SELECT 
    u.id,
    u.name,
    u."profile_image" as profile_image,
    lm.last_message_content,
    lm.last_message_image,
    lm.last_message_at,
    lm.last_sender_id,
    COALESCE(uc.unread_count, 0)::integer as unread_count
  FROM "user" u
  INNER JOIN conversation_users cu ON u.id = cu.other_user_id
  LEFT JOIN latest_messages lm ON u.id = lm.other_user_id
  LEFT JOIN unread_counts uc ON u.id = uc.other_user_id
  ORDER BY lm.last_message_at DESC NULLS LAST
`;




        // Salvar no cache
        // await this.cacheService.setChatOverview(userId, overview);
      // }
        return result;

    } catch (error) {
      this.logger.error(
        `Error getting optimized chats overview: ${error.message}`
      );
      throw error;
    }
  }
}
