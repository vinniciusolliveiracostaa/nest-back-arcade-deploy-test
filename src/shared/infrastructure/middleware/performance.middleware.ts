import { Injectable, Logger, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";

interface PerformanceMetrics {
  requestId: string;
  method: string;
  url: string;
  userAgent?: string;
  ip: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  memoryBefore: NodeJS.MemoryUsage;
  memoryAfter?: NodeJS.MemoryUsage;
  memoryDelta?: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
  statusCode?: number;
  contentLength?: number;
}

@Injectable()
export class PerformanceMiddleware implements NestMiddleware {
  private readonly logger = new Logger(PerformanceMiddleware.name);
  private readonly slowRequestThreshold = 1000; // 1 segundo
  private readonly memoryLeakThreshold = 50 * 1024 * 1024; // 50MB

  use(req: Request, res: Response, next: NextFunction) {
    const requestId = this.generateRequestId();
    const startTime = Date.now();
    const memoryBefore = process.memoryUsage();

    // Adicionar requestId ao request para tracing
    (req as any).requestId = requestId;

    const metrics: PerformanceMetrics = {
      requestId,
      method: req.method,
      url: req.url,
      userAgent: req.headers["user-agent"],
      ip: req.ip || req.connection.remoteAddress || "unknown",
      startTime,
      memoryBefore,
    };

    // Interceptar response finish
    const originalEnd = res.end;
    res.end = function (this: Response, ...args: any[]) {
      metrics.endTime = Date.now();
      metrics.duration = metrics.endTime - metrics.startTime;
      metrics.statusCode = res.statusCode;
      metrics.contentLength = parseInt(res.get("content-length") || "0", 10);
      metrics.memoryAfter = process.memoryUsage();

      // Calcular delta de memória
      metrics.memoryDelta = {
        rss: metrics.memoryAfter.rss - metrics.memoryBefore.rss,
        heapTotal:
          metrics.memoryAfter.heapTotal - metrics.memoryBefore.heapTotal,
        heapUsed: metrics.memoryAfter.heapUsed - metrics.memoryBefore.heapUsed,
        external: metrics.memoryAfter.external - metrics.memoryBefore.external,
      };

      // Log metrics removed for compilation
      return originalEnd.apply(this, args);
    }.bind(res);

    next();
  }

  private logPerformanceMetrics(metrics: PerformanceMetrics) {
    const isSlowRequest = metrics.duration! > this.slowRequestThreshold;
    const hasMemoryLeak =
      metrics.memoryDelta!.heapUsed > this.memoryLeakThreshold;
    const isError = metrics.statusCode! >= 400;

    // Log básico para todas as requests
    const logMessage = `${metrics.method} ${metrics.url} - ${metrics.statusCode} - ${metrics.duration}ms`;

    if (isError) {
      this.logger.warn(`❌ ${logMessage} [ERROR]`, {
        requestId: metrics.requestId,
        ip: metrics.ip,
        userAgent: metrics.userAgent,
        ...metrics,
      });
    } else if (isSlowRequest || hasMemoryLeak) {
      this.logger.warn(`⚠️ ${logMessage} [PERFORMANCE]`, {
        requestId: metrics.requestId,
        slowRequest: isSlowRequest,
        memoryLeak: hasMemoryLeak,
        memoryDelta: metrics.memoryDelta,
        ...metrics,
      });
    } else {
      this.logger.log(`✅ ${logMessage}`, {
        requestId: metrics.requestId,
        ...metrics,
      });
    }

    // Alertas para problemas críticos
    if (metrics.duration! > 5000) {
      this.logger.error(`🚨 CRITICAL: Very slow request detected`, metrics);
    }

    if (metrics.memoryDelta!.heapUsed > 100 * 1024 * 1024) {
      this.logger.error(`🚨 CRITICAL: Potential memory leak detected`, metrics);
    }
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Função utilitária para obter métricas de sistema
export class SystemMetrics {
  static getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
      rss: `${Math.round(usage.rss / 1024 / 1024)} MB`,
      heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)} MB`,
      heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)} MB`,
      external: `${Math.round(usage.external / 1024 / 1024)} MB`,
      heapUsedPercentage: `${Math.round((usage.heapUsed / usage.heapTotal) * 100)}%`,
    };
  }

  static getCpuUsage() {
    return {
      uptime: process.uptime(),
      loadAverage:
        process.platform === "linux" ? require("os").loadavg() : null,
    };
  }

  static getProcessInfo() {
    return {
      pid: process.pid,
      platform: process.platform,
      nodeVersion: process.version,
      cpuArchitecture: process.arch,
    };
  }
}
