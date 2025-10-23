import { plainToInstance, Transform, Type } from "class-transformer";
import {
  IsString,
  IsNumber,
  IsOptional,
  IsIn,
  validateSync,
  IsBoolean,
} from "class-validator";

export class EnvironmentVariables {
  @IsString()
  NODE_ENV!: string;

  @IsNumber()
  @Type(() => Number)
  PORT!: number;

  @IsString()
  DATABASE_URL!: string;

  @IsString()
  JWT_SECRET!: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_CLOUD_NAME?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_API_KEY?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_API_SECRET?: string;

  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  SMTP_PORT?: number;

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASS?: string;

  @IsOptional()
  @IsString()
  SMTP_FROM?: string;

  @IsOptional()
  @IsString()
  ALLOWED_ORIGINS?: string;

  @IsOptional()
  @IsString()
  SECURITY_WEBHOOK_URL?: string;

  @IsOptional()
  @IsString()
  SECURITY_WEBHOOK_TOKEN?: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === "true")
  SECURITY_EMAIL_ENABLED?: boolean;

  @IsOptional()
  @IsString()
  SECURITY_EMAIL_TO?: string;

  @IsOptional()
  @IsString()
  SECURITY_EMAIL_FROM?: string;

  @IsOptional()
  @IsString()
  BASE_URL?: string;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(`Environment validation failed: ${errors.toString()}`);
  }

  return validatedConfig;
}

// Cache para variáveis de ambiente
const envCache = new Map<string, string>();

export function getCachedEnv(key: string): string | undefined {
  if (!envCache.has(key)) {
    const value = process.env[key];
    if (value) {
      envCache.set(key, value);
    }
  }
  return envCache.get(key);
}

export function clearEnvCache(): void {
  envCache.clear();
}
