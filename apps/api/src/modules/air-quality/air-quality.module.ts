import { Injectable, Logger, Controller, Get, Query, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { parseOptionalFloat } from '../../common/parse.helpers'
import { CacheService } from '../../common/cache.service'
import { DatabaseService } from '../../database/database.service'
import type { AirQualityReading, AqiCategory } from '@ifal-datahub/types'

function calcAqi(pm25: number): number {
  const bp = [[0,12.0,0,50],[12.1,35.4,51,100],[35.5,55.4,101,150],[55.5,150.4,151,200],[150.5,250.4,201,300],[250.5,500.4,301,500]] as const
  for (const [cl,ch,il,ih] of bp) {
    if (pm25 >= cl && pm25 <= ch) return Math.round(((ih-il)/(ch-cl))*(pm25-cl)+il)
  }
  return 500
}

function getCategory(aqi: number): AqiCategory {
  if (aqi <= 50) return 'good'; if (aqi <= 100) return 'moderate'
  if (aqi <= 150) return 'unhealthy-sensitive'; if (aqi <= 200) return 'unhealthy'
  if (aqi <= 300) return 'very-unhealthy'; return 'hazardous'
}

interface OaqLocation {
  name: string
  coordinates: { latitude: number; longitude: number }
  sensors: Array<{ parameter: { name: string }; latest: { value: number } }>
}

@Injectable()
export class AirQualityService {
  private readonly logger = new Logger(AirQualityService.name)
  private readonly client: AxiosInstance
  private readonly TTL = 3600

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly db: DatabaseService,
  ) {
    const key = this.config.get<string>('OPENAQ_API_KEY')
    this.client = this.http.createClient({
      baseURL: this.config.get('OPENAQ_BASE_URL', 'https://api.openaq.org/v3'),
      timeoutMs: 15_000,
      headers: key ? { 'X-API-Key': key } : {},
    })
  }

  async getCurrent(lat?: number, lng?: number): Promise<AirQualityReading> {
    const la = lat ?? this.config.get<number>('DEFAULT_LAT', -9.6659)
    const lo = lng ?? this.config.get<number>('DEFAULT_LNG', -35.7350)
    return this.cache.getOrSet(`air:${la}:${lo}`, () => this.fetch(la, lo), this.TTL)
  }

  private async fetch(lat: number, lng: number): Promise<AirQualityReading> {
    const start = Date.now()
    try {
      const raw = await this.http.getWithRetry<{ results: OaqLocation[] }>(
        this.client, '/locations',
        { coordinates: `${lat},${lng}`, radius: 50_000, limit: 5, order_by: 'distance' },
      )
      const latencyMs = Date.now() - start
      if (!raw.results.length) return this.fallback(lat, lng)
      const loc = raw.results[0]!
      const get = (name: string) => loc.sensors.find((s) => s.parameter.name.toLowerCase().includes(name))?.latest.value ?? 0
      const pm25 = get('pm25')
      const aqi  = calcAqi(pm25)
      const reading: AirQualityReading = {
        aqi, category: getCategory(aqi), pm25, pm10: get('pm10'),
        o3: get('o3'), no2: get('no2'), so2: get('so2'), co: get('co'),
        stationName: loc.name,
        location: { lat, lng, city: 'Maceió', state: 'AL', country: 'BR' },
        updatedAt: new Date().toISOString(),
      }
      try {
        await this.db.sequelizeInstance.transaction(async (t) => {
          await this.db.models.airQualityReading.create(
            { sourceId: 'openaq', stationName: reading.stationName, lat, lng, city: 'Maceió', aqi, category: reading.category, pm25, pm10: reading.pm10, o3: reading.o3, no2: reading.no2, so2: reading.so2, co: reading.co, rawPayload: raw as unknown as object },
            { transaction: t },
          )
          await this.db.models.dataSource.update(
            { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
            { where: { id: 'openaq' }, transaction: t },
          )
        })
      } catch (e: unknown) {
        this.logger.warn('Persist failed', e)
      }
      return reading
    } catch (err) {
      await this.db.models.dataSource.update(
        { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
        { where: { id: 'openaq' } },
      ).catch(() => null)
      return this.fallback(lat, lng)
    }
  }

  private fallback(lat: number, lng: number): AirQualityReading {
    return { aqi: 0, category: 'unknown', pm25: 0, pm10: 0, o3: 0, no2: 0, so2: 0, co: 0, stationName: 'Dados indisponíveis', location: { lat, lng, city: 'Maceió', state: 'AL', country: 'BR' }, updatedAt: new Date().toISOString() }
  }
}

@ApiTags('Qualidade do Ar')
@Controller('air-quality')
export class AirQualityController {
  constructor(private readonly service: AirQualityService) {}

  @Get('current')
  @ApiOperation({ summary: 'Leitura atual de qualidade do ar' })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  getCurrent(
    @Query('lat') latStr?: string,
    @Query('lng') lngStr?: string,
  ) { return this.service.getCurrent(parseOptionalFloat(latStr), parseOptionalFloat(lngStr)) }
}

@Module({
  providers: [AirQualityService, HttpClientService, CacheService],
  controllers: [AirQualityController],
  exports: [AirQualityService],
})
export class AirQualityModule {}
