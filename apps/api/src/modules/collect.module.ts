import { Injectable, Logger, Controller, Get, OnModuleInit, Module } from '@nestjs/common'
import { Cron } from '@nestjs/schedule'
import { InjectQueue } from '@nestjs/bullmq'
import { Processor, WorkerHost } from '@nestjs/bullmq'
import { BullModule } from '@nestjs/bullmq'
import { Queue, Job } from 'bullmq'
import { ApiTags, ApiOperation, ApiExcludeController } from '@nestjs/swagger'
import { DatabaseService } from '../database/database.service'
import { CacheService } from '../common/cache.service'
import { WeatherService } from './weather/weather.module'
import { AirQualityService } from './air-quality/air-quality.module'
import { AlertsService } from './alerts/alerts.module'
import { TrafficService, TransportService, InsightsService } from './domain.modules'
import { WeatherModule } from './weather/weather.module'
import { AirQualityModule } from './air-quality/air-quality.module'
import { AlertsModule } from './alerts/alerts.module'
import { TrafficModule, TransportModule, InsightsModule } from './domain.modules'

export const COLLECT_QUEUE = 'collect'
type JobName = 'weather' | 'air-quality' | 'alerts-sync' | 'alerts-expire' | 'insights-generate' | 'traffic-collect' | 'transport-collect'

// ─── Scheduler ────────────────────────────────────────────

@Injectable()
export class CollectScheduler implements OnModuleInit {
  private readonly logger = new Logger(CollectScheduler.name)
  constructor(@InjectQueue(COLLECT_QUEUE) private readonly queue: Queue<null, unknown, JobName>) {}

  async onModuleInit() {
    await this.enqueue(['weather', 'air-quality', 'alerts-sync'])
    this.logger.log('Initial collect jobs enqueued')
  }

  @Cron('*/15 * * * *')
  async scheduleWeather() { await this.queue.add('weather', null, { removeOnComplete: 10 }) }

  @Cron('0 * * * *')
  async scheduleAir() { await this.queue.add('air-quality', null, { removeOnComplete: 10 }) }

  @Cron('*/30 * * * *')
  async scheduleAlerts() { await this.queue.add('alerts-sync', null, { removeOnComplete: 10 }) }

  @Cron('*/5 * * * *')
  async scheduleTraffic() { await this.queue.add('traffic-collect', null, { removeOnComplete: 10 }) }

  @Cron('*/15 * * * *')
  async scheduleTransport() { await this.queue.add('transport-collect', null, { removeOnComplete: 10 }) }

  @Cron('0 */6 * * *')
  async scheduleInsights() { await this.queue.add('insights-generate', null, { removeOnComplete: 5 }) }

  @Cron('0 */1 * * *')
  async scheduleExpire() { await this.queue.add('alerts-expire', null, { removeOnComplete: 5 }) }

  private async enqueue(jobs: JobName[]) {
    for (const name of jobs) await this.queue.add(name, null, { removeOnComplete: 5 })
  }
}

// ─── Worker ───────────────────────────────────────────────

@Processor(COLLECT_QUEUE, { concurrency: 2 })
export class CollectWorker extends WorkerHost {
  private readonly logger = new Logger(CollectWorker.name)

  constructor(
    private readonly weather: WeatherService,
    private readonly air: AirQualityService,
    private readonly alerts: AlertsService,
    private readonly traffic: TrafficService,
    private readonly transport: TransportService,
    private readonly insights: InsightsService,
  ) { super() }

  override async process(job: Job<null, unknown, JobName>): Promise<unknown> {
    const start = Date.now()
    this.logger.debug(`Processing: ${job.name}`)
    try {
      let result: unknown
      switch (job.name) {
        case 'weather':            result = await this.weather.getForecast(); break
        case 'air-quality':        result = await this.air.getCurrent(); break
        case 'alerts-sync':        result = { inserted: await this.alerts.syncFromInmet() }; break
        case 'alerts-expire':      result = { deactivated: await this.alerts.deactivateExpired() }; break
        case 'insights-generate':  result = { generated: await this.insights.generate() }; break
        case 'traffic-collect':    result = { inserted: await this.traffic.collect() }; break
        case 'transport-collect':  result = { inserted: await this.transport.collect() }; break
        default: return null
      }
      this.logger.log(`Job ${job.name} done in ${Date.now() - start}ms`)
      return result
    } catch (err) {
      this.logger.error(`Job ${job.name} failed: ${(err as Error).message}`)
      throw err
    }
  }
}

// ─── Collect Module ───────────────────────────────────────

@Module({
  imports: [
    BullModule.registerQueue({ name: COLLECT_QUEUE }),
    WeatherModule,
    AirQualityModule,
    AlertsModule,
    TrafficModule,
    TransportModule,
    InsightsModule,
  ],
  providers: [CollectScheduler, CollectWorker],
})
export class CollectModule {}

// ─── Health Controller ────────────────────────────────────

@ApiExcludeController()
@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService, private readonly cache: CacheService) {}

  @Get()
  @ApiOperation({ summary: 'Health check' })
  async check() {
    const [db, redis] = await Promise.all([this.db.healthCheck(), this.cache.healthCheck()])
    return {
      status: db && redis ? 'ok' : 'degraded',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      services: { database: db ? 'ok' : 'error', cache: redis ? 'ok' : 'error' },
    }
  }
}

// ─── Root Controller ──────────────────────────────────────

@ApiExcludeController()
@Controller('/')
export class RootController {
  @Get()
  @ApiOperation({ summary: 'API root' })
  root() {
    return {
      name: 'IFAL DataHub API',
      version: '2.0.0',
      docs: '/api/docs',
      health: '/health',
    }
  }
}
