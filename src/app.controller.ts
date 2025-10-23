import { Controller, Get, Redirect } from "@nestjs/common";
import { AppService } from "./app.service";

@Controller()
export class AppController {
  // ✅ Todos os endpoints implementados
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("health")
  healthCheck(): { status: string; timestamp: string } {
    return this.appService.getHealthCheck();
  }

  @Get("metrics")
  getMetrics() {
    return this.appService.getSystemMetrics();
  }

  @Get("version")
  getVersion() {
    return this.appService.getVersionInfo();
  }

  @Get("status")
  getStatus() {
    // ✅ Status page implementado
    return {
      ...this.appService.getHealthCheck(),
      ...this.appService.getVersionInfo(),
      system: this.appService.getSystemMetrics(),
    };
  }

  @Get("docs")
  @Redirect("/api-docs", 302)
  getDocs() {
    // ✅ Redirect para documentação implementado
    return;
  }
}
