import { Test, TestingModule } from "@nestjs/testing";
import { IpBlocklistService } from "./ip-blocklist.service";

describe("IpBlocklistService", () => {
  let service: IpBlocklistService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [IpBlocklistService],
    }).compile();

    service = module.get<IpBlocklistService>(IpBlocklistService);
  });

  afterEach(() => {
    // Limpar todas as listas após cada teste
    service.clearAllBlocked();
    service.clearWatchlist();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("IP blocking", () => {
    it("should block IP permanently", async () => {
      const ip = "192.168.1.100";
      const reason = "Test blocking";

      await service.addToBlocklist(ip, reason);
      const isBlocked = await service.isBlocked(ip);

      expect(isBlocked).toBe(true);
    });

    it("should block IP temporarily", async () => {
      const ip = "192.168.1.101";
      const reason = "Temporary block";
      const duration = 1; // 1 segundo

      await service.addToBlocklist(ip, reason, duration);
      let isBlocked = await service.isBlocked(ip);
      expect(isBlocked).toBe(true);

      // Aguardar expiração
      await new Promise((resolve) => setTimeout(resolve, 1200));
      isBlocked = await service.isBlocked(ip);
      expect(isBlocked).toBe(false);
    }, 10000);

    it("should remove IP from blocklist", async () => {
      const ip = "192.168.1.102";
      const reason = "Test removal";

      await service.addToBlocklist(ip, reason);
      expect(await service.isBlocked(ip)).toBe(true);

      const removed = await service.removeFromBlocklist(ip);
      expect(removed).toBe(true);
      expect(await service.isBlocked(ip)).toBe(false);

      // Tentar remover novamente
      const removedAgain = await service.removeFromBlocklist(ip);
      expect(removedAgain).toBe(false);
    });

    it("should get blocked IPs", async () => {
      const ip1 = "192.168.1.103";
      const ip2 = "192.168.1.104";

      await service.addToBlocklist(ip1, "Test 1");
      await service.addToBlocklist(ip2, "Test 2");

      const blockedIPs = await service.getBlockedIPs();
      expect(blockedIPs).toHaveLength(2);
      expect(blockedIPs.some((blocked) => blocked.ip === ip1)).toBe(true);
      expect(blockedIPs.some((blocked) => blocked.ip === ip2)).toBe(true);
    });

    it("should get blocked IPs count", async () => {
      await service.addToBlocklist("192.168.1.105", "Test");
      await service.addToBlocklist("192.168.1.106", "Test");

      const count = await service.getBlockedIpsCount();
      expect(count).toBe(2);
    });

    it("should clear all blocked IPs", async () => {
      await service.addToBlocklist("192.168.1.107", "Test");
      await service.addToBlocklist("192.168.1.108", "Test");

      const count = await service.clearAllBlocked();
      expect(count).toBe(2);

      const remainingCount = await service.getBlockedIpsCount();
      expect(remainingCount).toBe(0);
    });
  });

  describe("Watchlist management", () => {
    it("should add IP to watchlist", async () => {
      const ip = "192.168.1.200";
      const reason = "Suspicious activity";

      await service.addToWatchlist(ip, reason);
      const isInWatchlist = await service.isInWatchlist(ip);

      expect(isInWatchlist).toBe(true);
    });

    it("should increment request count for existing watchlist IP", async () => {
      const ip = "192.168.1.201";
      const reason = "Multiple attempts";

      await service.addToWatchlist(ip, reason);
      await service.addToWatchlist(ip, reason);
      await service.addToWatchlist(ip, reason);

      const watchlistIPs = await service.getWatchlistIPs();
      const watchlistEntry = watchlistIPs.find((entry) => entry.ip === ip);

      expect(watchlistEntry).toBeDefined();
      expect(watchlistEntry.requestCount).toBe(3);
    });

    it("should auto-block IP with excessive watchlist activity", async () => {
      const ip = "192.168.1.202";
      const reason = "Excessive activity";

      // Verificar estado inicial
      let isBlocked = await service.isBlocked(ip);
      let isInWatchlist = await service.isInWatchlist(ip);
      expect(isBlocked).toBe(false);
      expect(isInWatchlist).toBe(false);

      // Adicionar 21 vezes (threshold é 20, precisa ultrapassar)
      for (let i = 0; i < 21; i++) {
        await service.addToWatchlist(ip, reason);
      }

      // Verificar se foi bloqueado
      isBlocked = await service.isBlocked(ip);
      expect(isBlocked).toBe(true);

      // Após bloqueio automático, o IP deve ser removido da watchlist
      isInWatchlist = await service.isInWatchlist(ip);
      expect(isInWatchlist).toBe(false);
    });

    it("should get watchlist IPs", async () => {
      const ip1 = "192.168.1.203";
      const ip2 = "192.168.1.204";

      await service.addToWatchlist(ip1, "Test 1");
      await service.addToWatchlist(ip2, "Test 2");

      const watchlistIPs = await service.getWatchlistIPs();
      expect(watchlistIPs).toHaveLength(2);
      expect(watchlistIPs.some((watched) => watched.ip === ip1)).toBe(true);
      expect(watchlistIPs.some((watched) => watched.ip === ip2)).toBe(true);
    });

    it("should get watchlist count", async () => {
      await service.addToWatchlist("192.168.1.205", "Test");
      await service.addToWatchlist("192.168.1.206", "Test");

      const count = await service.getWatchlistCount();
      expect(count).toBe(2);
    });

    it("should clear watchlist", async () => {
      await service.addToWatchlist("192.168.1.207", "Test");
      await service.addToWatchlist("192.168.1.208", "Test");

      const count = await service.clearWatchlist();
      expect(count).toBe(2);

      const remainingCount = await service.getWatchlistCount();
      expect(remainingCount).toBe(0);
    });
  });

  describe("Suspicious activity tracking", () => {
    it("should track suspicious activity", async () => {
      const ip = "192.168.1.300";

      // Adicionar 6 atividades suspeitas (threshold é 5)
      for (let i = 0; i < 6; i++) {
        await service.trackSuspiciousActivity(ip);
      }

      const isInWatchlist = await service.isInWatchlist(ip);
      expect(isInWatchlist).toBe(true);
    });

    it("should ignore old suspicious activities", async () => {
      const ip = "192.168.1.301";

      // Simular atividade antiga modificando o timestamp
      const originalNow = Date.now;
      Date.now = jest.fn(() => originalNow() - 11 * 60 * 1000); // 11 minutos atrás

      for (let i = 0; i < 3; i++) {
        await service.trackSuspiciousActivity(ip);
      }

      // Restaurar Date.now e adicionar atividade recente
      Date.now = originalNow;

      for (let i = 0; i < 3; i++) {
        await service.trackSuspiciousActivity(ip);
      }

      const isInWatchlist = await service.isInWatchlist(ip);
      expect(isInWatchlist).toBe(false); // Apenas 3 atividades recentes, abaixo do threshold
    });
  });
});
