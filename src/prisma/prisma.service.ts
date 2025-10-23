import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
  Logger,
} from "@nestjs/common";
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  // ✅ Propriedade Message removida - não era utilizada
  private retryAttempts = 0;
  private readonly maxRetries = 5;
  private readonly retryDelay = 2000;

  async onModuleInit() {
    await this.connectWithRetry();
  }

  private async connectWithRetry(): Promise<void> {
    try {
      await this.$connect();
      this.logger.log("✅ Prisma conectado com sucesso");
      this.retryAttempts = 0; // Reset retry counter on success
    } catch (error) {
      this.retryAttempts++;
      this.logger.error(
        `❌ Falha na conexão com banco (tentativa ${this.retryAttempts}/${this.maxRetries}): ${error.message}`
      );

      if (this.retryAttempts < this.maxRetries) {
        this.logger.log(`🔄 Tentando reconectar em ${this.retryDelay}ms...`);
        await new Promise((resolve) =>
          setTimeout(resolve, this.retryDelay * this.retryAttempts)
        );
        return this.connectWithRetry();
      } else {
        this.logger.error("💥 Máximo de tentativas de conexão excedido");
        throw error;
      }
    }
  }

  async healthCheck(): Promise<{ status: string; details: any }> {
    try {
      await this.$queryRaw`SELECT 1`;
      return {
        status: "healthy",
        details: {
          connected: true,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        status: "unhealthy",
        details: {
          connected: false,
          error: error.message,
          timestamp: new Date().toISOString(),
        },
      };
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log("Prisma desconectado");
  }
}
