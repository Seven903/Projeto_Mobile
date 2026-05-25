import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { ScheduleModule } from '@nestjs/schedule'
import { BullModule } from '@nestjs/bullmq'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { validateConfig } from './config/env.config'
import { DatabaseModule } from './database/database.module'
import { CacheService } from './common/cache.service'
import { AuthModule } from './modules/auth/auth.module'
import { WeatherModule } from './modules/weather/weather.module'
import { AirQualityModule } from './modules/air-quality/air-quality.module'
import { AlertsModule } from './modules/alerts/alerts.module'
import { TrafficModule, TransportModule, InsightsModule, DataSourcesModule } from './modules/domain.modules'
import { ExportModule } from './modules/export.module'
import { CollectModule, HealthController, RootController } from './modules/collect.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateConfig, envFilePath: ['.env.local', '.env'] }),
    EventEmitterModule.forRoot({ wildcard: false, maxListeners: 20 }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ throttlers: [{ ttl: c.get<number>('THROTTLE_TTL_SEC', 60) * 1000, limit: c.get<number>('THROTTLE_LIMIT', 200) }] }),
    }),
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => {
        const url = c.get<string>('REDIS_URL', 'redis://localhost:6379')
        const parsed = new URL(url)
        return {
          connection: { host: parsed.hostname, port: parseInt(parsed.port || '6379', 10), password: parsed.password || undefined },
          defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: { count: 20 }, removeOnFail: { count: 10 } },
        }
      },
    }),
    DatabaseModule,
    AuthModule,
    WeatherModule,
    AirQualityModule,
    AlertsModule,
    TrafficModule,
    TransportModule,
    InsightsModule,
    DataSourcesModule,
    ExportModule,
    CollectModule,
  ],
  providers: [CacheService],
  controllers: [HealthController, RootController],
})
export class AppModule {}
