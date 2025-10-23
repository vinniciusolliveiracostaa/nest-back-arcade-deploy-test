import { Test, TestingModule } from "@nestjs/testing";
import { ExecutionContext, HttpException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RateLimitGuard } from "./rate-limit.guard";
import { IpBlocklistService } from "../services/ip-blocklist.service";
import { SecurityLoggerService } from "../services/security-logger.service";

describe("RateLimitGuard", () => {
  let guard: RateLimitGuard;
  let ipBlocklistService: jest.Mocked<IpBlocklistService>;
  let securityLogger: jest.Mocked<SecurityLoggerService>;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(async () => {
    const mockIpBlocklistService = {
      isInWatchlist: jest.fn(),
      trackSuspiciousActivity: jest.fn(),
    };

    const mockSecurityLogger = {
      logSecurityEvent: jest.fn(),
    };

    const mockReflector = {
      get: jest.fn(),
      getAll: jest.fn(),
      getAllAndMerge: jest.fn(),
      getAllAndOverride: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RateLimitGuard,
        {
          provide: IpBlocklistService,
          useValue: mockIpBlocklistService,
        },
        {
          provide: SecurityLoggerService,
          useValue: mockSecurityLogger,
        },
        {
          provide: Reflector,
          useValue: mockReflector,
        },
      ],
    }).compile();

    guard = module.get<RateLimitGuard>(RateLimitGuard);
    ipBlocklistService = module.get(IpBlocklistService);
    securityLogger = module.get(SecurityLoggerService);
    reflector = module.get(Reflector);
  });

  const createMockExecutionContext = (req: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => ({}),
      }),
    } as ExecutionContext;
  };

  const createMockRequest = (ip: string, userAgent: string = "test-agent") => ({
    ip,
    connection: { remoteAddress: ip },
    get: (header: string) => {
      if (header === "User-Agent") return userAgent;
      return undefined;
    },
    url: "/test",
    method: "GET",
  });

  it("should be defined", () => {
    expect(guard).toBeDefined();
  });

  describe("canActivate", () => {
    it("should allow normal requests", async () => {
      const req = createMockRequest("192.168.1.100");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockResolvedValue(false);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it("should apply stricter rate limiting for watchlist IPs", async () => {
      const req = createMockRequest("192.168.1.101");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockResolvedValue(true);

      // Fazer 21 requests rapidamente (limite da watchlist é 20)
      let blocked = false;
      for (let i = 0; i < 21; i++) {
        try {
          await guard.canActivate(context);
        } catch (error) {
          if (error instanceof HttpException && error.getStatus() === 429) {
            blocked = true;
            break;
          }
        }
      }

      expect(blocked).toBe(true);
      expect(securityLogger.logSecurityEvent).toHaveBeenCalledWith(
        "rate_limit_exceeded_watchlist",
        "192.168.1.101",
        expect.any(Object),
        "medium"
      );
    });

    it("should allow more requests for normal IPs", async () => {
      const req = createMockRequest("192.168.1.102");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockResolvedValue(false);

      // Fazer 50 requests (limite normal é 100)
      let blocked = false;
      for (let i = 0; i < 50; i++) {
        try {
          await guard.canActivate(context);
        } catch (error) {
          if (error instanceof HttpException && error.getStatus() === 429) {
            blocked = true;
            break;
          }
        }
      }

      expect(blocked).toBe(false);
    });

    it("should block normal IPs after exceeding limit", async () => {
      const req = createMockRequest("192.168.1.103");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockResolvedValue(false);

      // Fazer 101 requests (limite normal é 100)
      let blocked = false;
      for (let i = 0; i < 101; i++) {
        try {
          await guard.canActivate(context);
        } catch (error) {
          if (error instanceof HttpException && error.getStatus() === 429) {
            blocked = true;
            break;
          }
        }
      }

      expect(blocked).toBe(true);
      expect(securityLogger.logSecurityEvent).toHaveBeenCalledWith(
        "rate_limit_exceeded",
        "192.168.1.103",
        expect.any(Object),
        "low"
      );
      expect(ipBlocklistService.trackSuspiciousActivity).toHaveBeenCalledWith(
        "192.168.1.103"
      );
    });

    it("should log watchlist IP activity", async () => {
      const req = createMockRequest("192.168.1.104");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockResolvedValue(true);

      await guard.canActivate(context);

      expect(securityLogger.logSecurityEvent).toHaveBeenCalledWith(
        "watchlist_ip_activity",
        "192.168.1.104",
        expect.any(Object),
        "low"
      );
    });

    it("should handle errors gracefully", async () => {
      const req = createMockRequest("192.168.1.105");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockRejectedValue(
        new Error("Service error")
      );

      const result = await guard.canActivate(context);

      expect(result).toBe(true); // Should allow request on error
      expect(securityLogger.logSecurityEvent).toHaveBeenCalledWith(
        "rate_limit_error",
        "192.168.1.105",
        expect.objectContaining({
          error: "Service error",
        }),
        "medium"
      );
    });

    it("should extract IP from different headers", async () => {
      const testIp = "203.0.113.1";
      const req = {
        ip: "192.168.1.1",
        connection: { remoteAddress: "192.168.1.1" },
        get: (header: string) => {
          if (header === "x-forwarded-for") return `${testIp}, 192.168.1.1`;
          if (header === "User-Agent") return "test-agent";
          return undefined;
        },
        url: "/test",
        method: "GET",
      };

      const context = createMockExecutionContext(req);
      ipBlocklistService.isInWatchlist.mockResolvedValue(false);

      await guard.canActivate(context);

      // Como não está na watchlist, não deve haver log de atividade
      expect(securityLogger.logSecurityEvent).not.toHaveBeenCalledWith(
        "watchlist_ip_activity",
        expect.any(String),
        expect.any(Object),
        "low"
      );
    });

    it("should reset rate limit after time window", async () => {
      const req = createMockRequest("192.168.1.106");
      const context = createMockExecutionContext(req);

      ipBlocklistService.isInWatchlist.mockResolvedValue(false);

      // Fazer requests até quase o limite
      for (let i = 0; i < 99; i++) {
        await guard.canActivate(context);
      }

      // Simular limpeza de cache
      (guard as any).cleanup();

      // Agora deve permitir novos requests
      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });
  });

  describe("IP validation", () => {
    it("should validate IPv4 addresses correctly", () => {
      expect((guard as any).isValidIP("192.168.1.1")).toBe(true);
      expect((guard as any).isValidIP("10.0.0.1")).toBe(true);
      expect((guard as any).isValidIP("255.255.255.255")).toBe(true);
      expect((guard as any).isValidIP("invalid-ip")).toBe(false);
      expect((guard as any).isValidIP("999.999.999.999")).toBe(false);
    });

    it("should validate IPv6 addresses correctly", () => {
      expect(
        (guard as any).isValidIP("2001:0db8:85a3:0000:0000:8a2e:0370:7334")
      ).toBe(true);
      expect((guard as any).isValidIP("invalid-ipv6")).toBe(false);
    });
  });

  describe("cache management", () => {
    it("should clean up expired entries", () => {
      const consoleSpy = jest.spyOn(console, "log").mockImplementation();

      // Adicionar entradas ao cache diretamente
      const cache = (guard as any).requestCounts;
      cache.set("192.168.1.110", {
        count: 5,
        firstRequest: Date.now() - 61000,
        isBlocked: false,
      }); // Expirado
      cache.set("192.168.1.111", {
        count: 3,
        firstRequest: Date.now(),
        isBlocked: false,
      }); // Válido

      (guard as any).cleanup();

      expect(cache.has("192.168.1.110")).toBe(false);
      expect(cache.has("192.168.1.111")).toBe(true);

      consoleSpy.mockRestore();
    });
  });
});
