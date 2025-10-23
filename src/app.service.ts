import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
  private readonly startTime = new Date();

  getHello(): string {
    return "Hello World!";
  }

  getHealthCheck(): { status: string; timestamp: string } {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }

  getSystemMetrics() {
    const memoryUsage = process.memoryUsage();
    const uptime = process.uptime();

    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(uptime),
        formatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`,
      },
      memory: {
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(memoryUsage.external / 1024 / 1024)} MB`,
      },
      environment: process.env.NODE_ENV || "development",
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
    };
  }

  getVersionInfo() {
    return {
      name: "nest-back-arcade",
      version: "1.0.0",
      environment: process.env.NODE_ENV || "development",
      buildDate: this.startTime.toISOString(),
    };
  }
}
