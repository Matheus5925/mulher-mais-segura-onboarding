import { NestFactory }      from '@nestjs/core'
import { ValidationPipe }   from '@nestjs/common'
import { ConfigService }    from '@nestjs/config'
import { AppModule }        from './app.module'
import helmet               from 'helmet'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: process.env.NODE_ENV === 'production'
      ? ['error', 'warn']
      : ['log', 'error', 'warn', 'debug'],
  })

  const config = app.get(ConfigService)
  const isProd = config.get('NODE_ENV') === 'production'

  // ─── Security ─────────────────────────────────────────────────────────────
  app.getHttpAdapter().getInstance().set('trust proxy', 1)

  app.use(helmet({
    contentSecurityPolicy: isProd,
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
  }))

  // ─── API versioning prefix ────────────────────────────────────────────────
  app.setGlobalPrefix('v1')

  // ─── Validation pipe ──────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  // ─── CORS — nunca cair para '*' em produção ───────────────────────────────
  const allowedOrigins = config.get<string>('ALLOWED_ORIGINS', '')
  app.enableCors({
    origin: isProd
      ? allowedOrigins.split(',').filter(Boolean)
      : allowedOrigins ? allowedOrigins.split(',') : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })

  const port = config.get<number>('PORT', 3100)
  await app.listen(port)

  console.log(`
  ╔════════════════════════════════════════════╗
  ║   Mulher Mais Segura — Onboarding API      ║
  ║   Tenant Discovery & Registration          ║
  ║   HTTP → http://localhost:${port}/v1          ║
  ╚════════════════════════════════════════════╝
  `)
}

bootstrap()
