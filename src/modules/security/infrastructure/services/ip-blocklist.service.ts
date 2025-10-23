import { Injectable, Logger } from "@nestjs/common";

export interface BlockedIP {
  ip: string;
  reason: string;
  blockedAt: Date;
  expiresAt?: Date;
  permanent: boolean;
}

export interface WatchlistIP {
  ip: string;
  reason: string;
  addedAt: Date;
  requestCount: number;
  lastSeen: Date;
}

@Injectable()
export class IpBlocklistService {
  private readonly logger = new Logger(IpBlocklistService.name);
  private blockedIPs = new Map<string, BlockedIP>();
  private watchlistIPs = new Map<string, WatchlistIP>();
  private suspiciousActivities = new Map<string, number[]>(); // IP -> timestamps

  constructor() {
    // Inicializar com alguns IPs conhecidamente maliciosos
    this.initializeKnownMaliciousIPs();

    // Limpar IPs expirados a cada 5 minutos
    setInterval(() => this.cleanupExpiredIPs(), 5 * 60 * 1000);
  }

  private initializeKnownMaliciousIPs(): void {
    const knownMaliciousIPs = [
      // Alguns IPs conhecidamente maliciosos (você pode expandir esta lista)
      "0.0.0.0",
      "127.0.0.1/8", // Loopback (só para teste, remova em produção)
    ];

    // Não vamos adicionar IPs reais aqui por segurança
    this.logger.log("Sistema de blocklist de IPs inicializado");
  }

  async isBlocked(ip: string): Promise<boolean> {
    const blocked = this.blockedIPs.get(ip);

    if (!blocked) return false;

    // Verificar se o bloqueio expirou
    if (
      !blocked.permanent &&
      blocked.expiresAt &&
      blocked.expiresAt < new Date()
    ) {
      this.blockedIPs.delete(ip);
      this.logger.log(`Bloqueio temporário expirado para IP: ${ip}`);
      return false;
    }

    return true;
  }

  async addToBlocklist(
    ip: string,
    reason: string,
    durationSeconds?: number
  ): Promise<void> {
    const now = new Date();
    const expiresAt = durationSeconds
      ? new Date(now.getTime() + durationSeconds * 1000)
      : undefined;

    const blockedIP: BlockedIP = {
      ip,
      reason,
      blockedAt: now,
      expiresAt,
      permanent: !durationSeconds,
    };

    this.blockedIPs.set(ip, blockedIP);

    this.logger.warn(
      `IP bloqueado: ${ip} - Razão: ${reason} - ${
        durationSeconds ? `Duração: ${durationSeconds}s` : "Permanente"
      }`
    );
  }

  async removeFromBlocklist(ip: string): Promise<boolean> {
    if (this.blockedIPs.has(ip)) {
      this.blockedIPs.delete(ip);
      this.logger.log(`IP removido da blocklist: ${ip}`);
      return true;
    }
    return false;
  }

  async addToWatchlist(ip: string, reason: string): Promise<void> {
    const existing = this.watchlistIPs.get(ip);

    if (existing) {
      existing.requestCount++;
      existing.lastSeen = new Date();
      existing.reason = reason; // Atualizar com a razão mais recente
    } else {
      const watchlistIP: WatchlistIP = {
        ip,
        reason,
        addedAt: new Date(),
        requestCount: 1,
        lastSeen: new Date(),
      };
      this.watchlistIPs.set(ip, watchlistIP);
    }

    // Se um IP na watchlist tem muitas atividades suspeitas, bloqueá-lo automaticamente
    const watchlistEntry = this.watchlistIPs.get(ip)!;
    if (watchlistEntry.requestCount > 20) {
      // Threshold configurável
      await this.addToBlocklist(
        ip,
        `Automatic block - excessive suspicious activity (${watchlistEntry.requestCount} incidents)`,
        3600 // 1 hora
      );
      this.watchlistIPs.delete(ip);
    }
  }

  async trackSuspiciousActivity(ip: string): Promise<void> {
    const now = Date.now();
    const activities = this.suspiciousActivities.get(ip) || [];

    // Manter apenas atividades dos últimos 10 minutos
    const recentActivities = activities.filter(
      (timestamp) => now - timestamp < 10 * 60 * 1000
    );
    recentActivities.push(now);

    this.suspiciousActivities.set(ip, recentActivities);

    // Se há muitas atividades suspeitas em pouco tempo, adicionar à watchlist
    if (recentActivities.length > 5) {
      // Threshold configurável
      await this.addToWatchlist(ip, "Multiple suspicious activities detected");
    }
  }

  async isInWatchlist(ip: string): Promise<boolean> {
    return this.watchlistIPs.has(ip);
  }

  async getBlockedIPs(): Promise<BlockedIP[]> {
    return Array.from(this.blockedIPs.values());
  }

  async getWatchlistIPs(): Promise<WatchlistIP[]> {
    return Array.from(this.watchlistIPs.values());
  }

  async getBlockedIpsCount(): Promise<number> {
    return this.blockedIPs.size;
  }

  async getWatchlistCount(): Promise<number> {
    return this.watchlistIPs.size;
  }

  private cleanupExpiredIPs(): void {
    const now = new Date();
    let cleanedCount = 0;

    for (const [ip, blocked] of this.blockedIPs.entries()) {
      if (!blocked.permanent && blocked.expiresAt && blocked.expiresAt < now) {
        this.blockedIPs.delete(ip);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.logger.log(
        `Limpeza realizada: ${cleanedCount} IPs removidos da blocklist`
      );
    }

    // Limpar watchlist de IPs antigos (mais de 24 horas sem atividade)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    let watchlistCleaned = 0;

    for (const [ip, watchlistEntry] of this.watchlistIPs.entries()) {
      if (watchlistEntry.lastSeen < oneDayAgo) {
        this.watchlistIPs.delete(ip);
        watchlistCleaned++;
      }
    }

    if (watchlistCleaned > 0) {
      this.logger.log(
        `Limpeza da watchlist: ${watchlistCleaned} IPs removidos`
      );
    }
  }

  async clearAllBlocked(): Promise<number> {
    const count = this.blockedIPs.size;
    this.blockedIPs.clear();
    this.logger.warn(`Todos os IPs bloqueados foram removidos (${count} IPs)`);
    return count;
  }

  async clearWatchlist(): Promise<number> {
    const count = this.watchlistIPs.size;
    this.watchlistIPs.clear();
    this.logger.log(`Watchlist limpa (${count} IPs removidos)`);
    return count;
  }

  // Método para verificar se um IP está em uma sub-rede específica
  private isInSubnet(ip: string, subnet: string): boolean {
    // Implementação básica - pode ser expandida com bibliotecas específicas
    if (subnet.includes("/")) {
      const [network] = subnet.split("/");
      return ip.startsWith(network.split(".").slice(0, -1).join("."));
    }
    return ip === subnet;
  }
}
