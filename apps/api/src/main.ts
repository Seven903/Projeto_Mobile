import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify'
import { ValidationPipe, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module'
import { GlobalExceptionFilter } from './common/filters/exception.filter'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'

async function bootstrap() {
  const logger = new Logger('Bootstrap')

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
    { bufferLogs: false },
  )

  const config = app.get(ConfigService)
  const port   = config.get<number>('PORT', 4000)
  const isProd = config.get<string>('NODE_ENV') === 'production'

  // Register Fastify plugins via raw instance to avoid peer-dep version conflicts
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fastify = app.getHttpAdapter().getInstance() as any
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  await fastify.register(require('@fastify/helmet'), { contentSecurityPolicy: isProd, crossOriginEmbedderPolicy: false })
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  await fastify.register(require('@fastify/compress'), { encodings: ['gzip', 'deflate'] })

  // CORS — allow Expo Go + any mobile client in dev
  app.enableCors({
    origin: isProd ? (config.get<string>('CORS_ORIGINS', '*')).split(',') : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })

  app.setGlobalPrefix('api', { exclude: ['health', '/'] })

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }))

  app.useGlobalFilters(new GlobalExceptionFilter())
  app.useGlobalInterceptors(new TransformInterceptor())

  // Swagger — always available for mobile dev debugging
  const swaggerConfig = new DocumentBuilder()
    .setTitle('IFAL DataHub API v2')
    .setDescription('Backend para o app mobile IFAL DataHub (React Native + Expo)')
    .setVersion('2.0.0')
    .addBearerAuth()
    .addTag('Auth').addTag('Clima').addTag('Qualidade do Ar')
    .addTag('Alertas').addTag('Trânsito').addTag('Transporte Público')
    .addTag('Insights').addTag('Fontes de Dados')
    .build()

  const document = SwaggerModule.createDocument(app, swaggerConfig)
  SwaggerModule.setup('api/docs', app, document, { swaggerOptions: { persistAuthorization: true } })

  await app.listen(port, '0.0.0.0')
  logger.log(`API → http://0.0.0.0:${port}`)
  logger.log(`Swagger → http://localhost:${port}/api/docs`)
  logger.log(`Health  → http://localhost:${port}/health`)
}

bootstrap().catch((err) => {
  console.error('FATAL STARTUP ERROR:', err)
  new Logger('Bootstrap').error('Fatal startup error', err)
  process.exit(1)
})
