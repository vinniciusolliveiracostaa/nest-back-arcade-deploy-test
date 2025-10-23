import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ValidationPipe, Logger } from '@nestjs/common'
import * as fs from 'fs'
import * as path from 'path'
async function bootstrap() {
  const logger = new Logger('Bootstrap')

  // Validar variáveis de ambiente críticas na inicialização
  const requiredEnvVars = ['DATABASE_URL', 'JWT_SECRET']
  const missingEnvVars = requiredEnvVars.filter(
    (envVar) => !process.env[envVar],
  )

  if (missingEnvVars.length > 0) {
    logger.error(
      `❌ Missing required environment variables: ${missingEnvVars.join(', ')}`,
    )
    process.exit(1)
  }

  logger.log('✅ Environment variables validated successfully')

  // Graceful shutdown handlers
  process.on('SIGINT', async () => {
    logger.log('🛑 SIGINT received, gracefully shutting down...')
    await app.close()
    process.exit(0)
  })

  process.on('SIGTERM', async () => {
    logger.log('🛑 SIGTERM received, gracefully shutting down...')
    await app.close()
    process.exit(0)
  })
  //  const httpsOptions = {
  //     key: fs.readFileSync(path.join(__dirname, "../ssl/server.key")),
  //     cert: fs.readFileSync(path.join(__dirname, "../ssl/server.crt")),
  //   };
  // Funcionalidades avançadas para implementação futura:
  // - Helmet para headers de segurança
  // - Compressão gzip/brotli
  // - Rate limiting global
  // - Health checks avançados
  // - Documentação Swagger automática
  // Cria uma instância do NestJS padrão (sem Express customizado)
  //const app = await NestFactory.create(AppModule, {httpsOptions,
  //  logger: ["error", "warn", "log", "debug", "verbose"],
  //});
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'], // keep your logging if needed
  })
  // Headers de segurança manuais com CSP rigoroso
  app.use((req, res, next) => {
    // Content Security Policy rigoroso para produção
    const cspPolicy =
      process.env.NODE_ENV === 'production'
        ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live https://js.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https: http:; media-src 'self' blob: https:; connect-src 'self' https: wss: ws:; frame-src 'self' https://js.stripe.com; worker-src 'self' blob:; manifest-src 'self';"
        : "default-src 'self' 'unsafe-inline' 'unsafe-eval'; img-src 'self' data: blob: https: http:; connect-src 'self' https: http: ws: wss:; frame-src 'self';"

    res.setHeader('Content-Security-Policy', cspPolicy)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-XSS-Protection', '1; mode=block')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=()',
    )

    if (process.env.NODE_ENV === 'production') {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains; preload',
      )
      res.setHeader('Expect-CT', 'max-age=86400, enforce')
    }

    // Security headers para APIs
    res.setHeader('X-Powered-By', 'Arcade-Lunar-API')
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate',
    )
    res.setHeader('Pragma', 'no-cache')
    res.setHeader('Expires', '0')
    res.setHeader('Surrogate-Control', 'no-store')

    next()
  })

  // Pipes de validação global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: process.env.NODE_ENV === 'production', // Mais restritivo em produção
      transform: true,
      transformOptions: {
        enableImplicitConversion: true, // Conversão implícita de tipos
      },
      disableErrorMessages: process.env.NODE_ENV === 'production',
    }),
  )

  // CORS configurado para produção
  const allowedOrigins =
    process.env.NODE_ENV === 'production'
      ? process.env.ALLOWED_ORIGINS?.split(',') || [
          'https://arcadelunar.com.br',
        ]
      : [
          'http://localhost:3000',
          'http://localhost:8081',
          'http://192.168.1.0/24',
        ]

  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
    ],
    credentials: true,
    maxAge: 86400, // Cache preflight por 24 horas
  })

  // Inicia o servidor
  const port = process.env.PORT || 3000
  await app.listen(port, '0.0.0.0')

  logger.log(`🚀 Aplicação rodando na porta ${port}`)
  logger.log(`🔒 Ambiente: ${process.env.NODE_ENV || 'development'}`)
  logger.log(`🌐 CORS configurado para: ${allowedOrigins.join(', ')}`)
  logger.log(`🛡️  Headers de segurança ativados`)

  return app
}

bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap')
  logger.error('Erro ao inicializar a aplicação:', error)
  process.exit(1)
})
