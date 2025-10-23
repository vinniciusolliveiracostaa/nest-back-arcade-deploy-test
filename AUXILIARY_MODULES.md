# 🔧 Módulos Auxiliares e Utilitários

## Visão Geral

Esta documentação descreve os módulos auxiliares da API Arcade Lunar que não expõem endpoints REST, mas são fundamentais para o funcionamento do sistema. Estes módulos fornecem serviços, configurações e utilitários internos.

---

## ☁️ Módulo Cloudinary (`cloudinarys`)

### Visão Geral

O módulo Cloudinary gerencia upload e manipulação de imagens, oferecendo integração com Cloudinary e fallback para armazenamento local. Implementa o padrão de upload híbrido.

### Estrutura

```
src/modules/cloudinarys/
├── cloudinarys.module.ts
├── domain/
│   ├── repositories/
│   │   └── cloudinary-repository.interface.ts
│   └── services/
│       ├── cloudinary-service.interface.ts
│       └── hybrid-upload-service.interface.ts
└── infrastructure/
    └── services/
        ├── cloudinary.service.ts
        ├── hybrid-upload.service.ts
        ├── local-storage.service.ts
        ├── r2-storage.service.ts
        ├── image-processing.service.ts
        └── upload-validation.service.ts
```

### Serviços Principais

#### UploadOrchestratorService ⭐ **NOVO**

**Responsabilidade:** Coordenação de uploads por categoria.

```typescript
interface UploadOrchestratorService {
  uploadImage(request: UploadRequest): Promise<UploadResult>;
  deleteImage(url: string, category?: string): Promise<void>;
  bulkDeleteImages(urls: string[], category?: string): Promise<any>;
  getStorageStats(): Promise<any>;
}
```

#### UploadCleanupService ⭐ **NOVO**

**Responsabilidade:** Gerenciamento de cleanup e soft delete.

```typescript
interface UploadCleanupService {
  runCleanupJob(): Promise<CleanupJobResult>;
  getCleanupStats(): Promise<any>;
  forceCleanup(): Promise<CleanupJobResult>;
}
```

#### HybridUploadService

**Responsabilidade:** Upload híbrido com fallback automático.

```typescript
interface HybridUploadService {
  uploadPostImage(file: Express.Multer.File): Promise<string>;
  uploadCommunityImage(file: Express.Multer.File): Promise<string>;
  uploadChatImage(file: Express.Multer.File): Promise<string>;
  uploadProfileImage(file: Express.Multer.File): Promise<string>;
  uploadBannerImage(file: Express.Multer.File): Promise<string>;
}
```

**Estratégia de Fallback:**

1. **Desenvolvimento:** Armazenamento local (`uploads/`)
2. **Produção:** Cloudinary → R2 (se Cloudinary falhar)

#### CloudinaryService

**Responsabilidade:** Integração direta com Cloudinary.

```typescript
interface CloudinaryService {
  uploadImage(file: Buffer, folder: string): Promise<string>;
  deleteImage(publicId: string): Promise<void>;
  transformImage(url: string, transformations: any): string;
}
```

#### LocalStorageService

**Responsabilidade:** Armazenamento local de imagens.

```typescript
interface LocalStorageService {
  saveImage(file: Buffer, filename: string, folder: string): Promise<string>;
  deleteImage(filepath: string): Promise<void>;
  getImageUrl(filepath: string): string;
}
```

### Configuração

```typescript
// .env
CLOUDINARY_CLOUD_NAME = your - cloud - name;
CLOUDINARY_API_KEY = your - api - key;
CLOUDINARY_API_SECRET = your - api - secret;
R2_ACCESS_KEY_ID = your - r2 - key;
R2_SECRET_ACCESS_KEY = your - r2 - secret;
R2_BUCKET_NAME = your - bucket;
R2_ENDPOINT = your - r2 - endpoint;
```

### Uso nos Módulos

```typescript
// Em PostsService
@Injectable()
export class PostsService {
  constructor(private readonly hybridUploadService: HybridUploadService) {}

  async createPost(data: CreatePostDto, image?: Express.Multer.File) {
    let imageUrl: string | undefined;

    if (image) {
      imageUrl = await this.hybridUploadService.uploadPostImage(image);
    }

    // ... resto da lógica
  }
}
```

---

## 🔄 Módulo Shared (`shared`)

### Visão Geral

O módulo Shared fornece utilitários, configurações, filtros e serviços compartilhados entre todos os módulos da aplicação.

### Estrutura

```
src/shared/
├── shared.module.ts
├── application/
│   ├── repositories/
│   │   └── base-repository.interface.ts
│   └── use-cases/
│       └── base-use-case.interface.ts
├── config/
│   └── env.validation.ts
├── decorators/
│   └── current-user.decorator.ts
├── domain/
│   ├── entities/
│   │   └── base-entity.ts
│   ├── errors/
│   │   └── base-error.ts
│   ├── services/
│   │   └── base-service.interface.ts
│   └── value-objects/
│       ├── email.value-object.ts
│       └── password.value-object.ts
├── infrastructure/
│   ├── adapters/
│   ├── filters/
│   │   └── global-exception.filter.ts
│   ├── middleware/
│   │   ├── error-tracking.middleware.ts
│   │   └── request-logging.middleware.ts
│   └── services/
│       ├── email.service.ts
│       ├── sentry.service.ts
│       ├── logger.service.ts
│       └── cache.service.ts
└── interfaces/
    └── authenticated-request.interface.ts
```

### Componentes Principais

#### GlobalExceptionFilter

**Responsabilidade:** Captura e trata todas as exceções da aplicação.

```typescript
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    // Log da exceção
    // Envio para Sentry
    // Envio de email para admins
    // Resposta padronizada
  }
}
```

#### CurrentUserDecorator

**Responsabilidade:** Extrai usuário autenticado do request.

```typescript
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  }
);
```

#### UnifiedUploadService ⭐ **NOVO**

**Responsabilidade:** Serviço unificado para upload de imagens em todos os módulos.

```typescript
interface UnifiedUploadService {
  uploadProfileImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult>;
  uploadBannerImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult>;
  uploadPostImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult>;
  uploadCommunityImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult>;
  uploadChatImage(
    file: Express.Multer.File,
    userId?: string
  ): Promise<UploadResult>;
  uploadImage(request: UploadRequest): Promise<UploadResult>;
  deleteImage(url: string, category?: string): Promise<void>;
  bulkDeleteImages(urls: string[], category?: string): Promise<any>;
  getStorageStats(): Promise<any>;
}
```

**Benefícios:**

- Elimina duplicação de código entre módulos
- Interface consistente para todos os tipos de upload
- Fácil manutenção e extensão

#### EmailService

**Responsabilidade:** Envio de emails transacionais.

```typescript
interface EmailService {
  sendWelcomeEmail(user: User): Promise<void>;
  sendPasswordResetEmail(user: User, token: string): Promise<void>;
  sendEmailVerification(user: User, token: string): Promise<void>;
  sendNotificationEmail(user: User, notification: Notification): Promise<void>;
}
```

#### SentryService

**Responsabilidade:** Integração com Sentry para error tracking.

```typescript
interface SentryService {
  captureException(exception: Error, context?: any): void;
  captureMessage(message: string, level?: string): void;
  setUser(user: User): void;
  setTag(key: string, value: string): void;
}
```

#### LoggerService

**Responsabilidade:** Logging estruturado da aplicação.

```typescript
interface LoggerService {
  log(message: string, context?: string): void;
  error(message: string, trace?: string, context?: string): void;
  warn(message: string, context?: string): void;
  debug(message: string, context?: string): void;
}
```

### Value Objects

#### Email

```typescript
export class Email extends ValueObject<string> {
  constructor(value: string) {
    super(value);
    this.validate();
  }

  private validate(): void {
    // Validação RFC 5322
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

    if (!emailRegex.test(this.value)) {
      throw new InvalidEmailError();
    }
  }
}
```

#### Password

```typescript
export class Password extends ValueObject<string> {
  constructor(value: string) {
    super(value);
    this.validate();
  }

  private validate(): void {
    // Mínimo 8 caracteres
    // Pelo menos 1 maiúscula, 1 minúscula, 1 número
    // Pelo menos 1 caractere especial
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordRegex.test(this.value)) {
      throw new InvalidPasswordError();
    }
  }
}
```

---

## 🗄️ Módulo Prisma (`prisma`)

### Visão Geral

O módulo Prisma fornece a camada de acesso a dados usando Prisma ORM, com configuração de conexão e migrações.

### Estrutura

```
src/prisma/
├── prisma.module.ts
└── prisma.service.ts
```

### PrismaService

**Responsabilidade:** Cliente Prisma configurado e gerenciado.

```typescript
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async enableShutdownHooks(app: INestApplication) {
    this.$on("beforeExit", async () => {
      await app.close();
    });
  }
}
```

### Configuração

```typescript
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Modelos da aplicação...
```

### Migrações

```bash
# Gerar migração
npx prisma migrate dev --name nome-da-migracao

# Aplicar migrações em produção
npx prisma migrate deploy

# Reset do banco (desenvolvimento)
npx prisma migrate reset
```

---

## 🔐 Módulo Security (`security`)

### Visão Geral

O módulo Security fornece funcionalidades de segurança além dos endpoints REST, incluindo middleware, guards e serviços de proteção.

### Componentes de Segurança

#### RateLimitingGuard

**Responsabilidade:** Proteção contra ataques de força bruta.

```typescript
@Injectable()
export class RateLimitingGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const ip = request.ip;

    // Verificar limite de requisições por IP
    return this.checkRateLimit(ip);
  }
}
```

#### RateLimitingMiddleware ⭐ **NOVO**

**Responsabilidade:** Rate limiting e bloqueio de IPs.

```typescript
@Injectable()
export class RateLimitingMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    const ip = this.getClientIP(req);

    // Verificar se IP está bloqueado
    if (this.isIPBlocked(ip)) {
      throw new ForbiddenException("Rate limit exceeded");
    }

    // Verificar rate limit
    if (this.isRateLimited(ip)) {
      this.blockIP(ip);
      throw new ForbiddenException("Rate limit exceeded");
    }

    // Incrementar contador
    this.incrementCounter(ip);

    next();
  }
}
```

#### ThreatDetectionMiddleware ⭐ **NOVO**

**Responsabilidade:** Detecção de ameaças e geolocation.

```typescript
@Injectable()
export class ThreatDetectionMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    const ip = this.getClientIP(req);
    const userAgent = req.get("User-Agent") || "unknown";

    // Honeypot detection
    if (this.isHoneypotPath(req.url)) {
      throw new ForbiddenException("Access denied");
    }

    // Bot detection
    if (this.isSuspiciousBot(userAgent, req)) {
      await this.securityLogger.logSecurityEvent("bot_detected", ip, {
        userAgent,
      });
    }

    // Geolocation check
    await this.performGeolocationCheck(ip, userAgent, req.url);

    next();
  }
}
```

#### SecurityMiddleware

**Responsabilidade:** Middleware de segurança geral (simplificado).

```typescript
@Injectable()
export class SecurityMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: Function) {
    // Headers de segurança
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-XSS-Protection", "1; mode=block");

    // Sanitização de input
    this.sanitizeInput(req);

    next();
  }
}
```

#### IPBlockingService

**Responsabilidade:** Bloqueio de IPs maliciosos.

```typescript
interface IPBlockingService {
  blockIP(ip: string, reason: string, duration?: number): Promise<void>;
  unblockIP(ip: string): Promise<void>;
  isIPBlocked(ip: string): Promise<boolean>;
  getBlockedIPs(): Promise<BlockedIP[]>;
}
```

---

## 📊 Módulo de Monitoramento

### Visão Geral

Sistema de monitoramento distribuído entre vários módulos para observabilidade da aplicação.

### Componentes

#### ErrorTrackingMiddleware

```typescript
@Injectable()
export class ErrorTrackingMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: Function) {
    const startTime = Date.now();

    res.on("finish", () => {
      const duration = Date.now() - startTime;

      // Log da requisição
      this.logger.log(
        `${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`
      );

      // Métricas
      this.metricsService.recordRequest(
        req.method,
        req.url,
        res.statusCode,
        duration
      );

      // Alertas para erros
      if (res.statusCode >= 500) {
        this.alertService.sendAlert("High Error Rate", {
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
        });
      }
    });

    next();
  }
}
```

#### MetricsService

```typescript
interface MetricsService {
  recordRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number
  ): void;
  recordDatabaseQuery(query: string, duration: number): void;
  recordCacheHit(key: string): void;
  recordCacheMiss(key: string): void;
  getMetrics(): MetricsData;
}
```

---

## 🔧 Configurações Globais

### Environment Variables

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/arcade_lunar"

# JWT
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"

# Email
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Cloudinary
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

# Sentry
SENTRY_DSN="your-sentry-dsn"
SENTRY_ENVIRONMENT="development"

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Configuração de Logs

```typescript
// NestJS Logger Configuration
const app = await NestFactory.create(AppModule, {
  logger: ["error", "warn", "log", "debug", "verbose"],
});

// Winston Logger (opcional)
const logger = WinstonModule.createLogger({
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
    }),
    new winston.transports.File({
      filename: "logs/combined.log",
    }),
  ],
});
```

---

## 📋 Checklist de Configuração

### Módulos Auxiliares

- [ ] Configurar variáveis de ambiente
- [ ] Configurar Prisma e migrações
- [ ] Configurar Cloudinary/R2
- [ ] Configurar Sentry
- [ ] Configurar email service
- [ ] Configurar rate limiting
- [ ] Configurar logging
- [ ] Configurar cache
- [ ] Testar fallbacks de upload
- [ ] Configurar monitoramento

### Segurança

- [ ] Configurar headers de segurança
- [ ] Configurar CORS
- [ ] Configurar rate limiting
- [ ] Configurar sanitização de input
- [ ] Configurar validação de JWT
- [ ] Configurar bloqueio de IP
- [ ] Configurar logs de segurança
- [ ] Configurar alertas

### Monitoramento

- [ ] Configurar métricas
- [ ] Configurar alertas
- [ ] Configurar dashboards
- [ ] Configurar logs estruturados
- [ ] Configurar error tracking
- [ ] Configurar performance monitoring

---

## 🔗 Links Relacionados

- **[API_DOCUEMNTATION.md](../API_DOCUEMNTATION.md)** - Documentação geral da API
- **[API_MODULES_INDEX.md](../API_MODULES_INDEX.md)** - Índice de módulos
- **[WEBSOCKET_REALTIME.md](../WEBSOCKET_REALTIME.md)** - Documentação WebSocket
- **[prisma/schema.prisma](../prisma/schema.prisma)** - Schema do banco de dados
