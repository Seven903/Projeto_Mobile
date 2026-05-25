import { Injectable, Logger, Controller, Get, Query, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { parseOptionalFloat } from '../../common/parse.helpers'
import { CacheService } from '../../common/cache.service'
import { DatabaseService } from '../../database/database.service'
import type { WeatherForecast, WeatherCurrent, WeatherHourly, WeatherDaily } from '@ifal-datahub/types'

// ─── Open-Meteo raw types ──────────────────────────────────

interface OmCurrent {
  temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number
  wind_speed_10m: number; wind_direction_10m: number; precipitation: number
  weather_code: number; uv_index: number; surface_pressure: number
  visibility: number; cloud_cover: number
}

interface OmResponse {
  current: OmCurrent
  hourly: { time: string[]; temperature_2m: number[]; relative_humidity_2m: number[]; precipitation: number[]; wind_speed_10m: number[]; weather_code: number[] }
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_sum: number[]; weather_code: number[]; uv_index_max: number[] }
}

const WMO: Record<number, string> = {
  0: 'Céu limpo', 1: 'Predomin. limpo', 2: 'Parcialmente nublado', 3: 'Encoberto',
  45: 'Neblina', 51: 'Garoa leve', 61: 'Chuva leve', 63: 'Chuva moderada',
  65: 'Chuva forte', 80: 'Pancadas leves', 81: 'Pancadas moderadas', 82: 'Pancadas fortes',
  95: 'Tempestade',
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name)
  private readonly client: AxiosInstance
  private readonly TTL = 900

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly db: DatabaseService,
  ) {
    this.client = this.http.createClient({ baseURL: this.config.get('OPEN_METEO_BASE_URL', 'https://api.open-meteo.com/v1') })
  }

  async getForecast(lat?: number, lng?: number): Promise<WeatherForecast> {
    const la = lat ?? this.config.get<number>('DEFAULT_LAT', -9.6659)
    const lo = lng ?? this.config.get<number>('DEFAULT_LNG', -35.7350)
    return this.cache.getOrSet(`weather:${la}:${lo}`, () => this.fetch(la, lo), this.TTL)
  }

  private async fetch(lat: number, lng: number): Promise<WeatherForecast> {
    const start = Date.now()
    try {
      const raw = await this.http.getWithRetry<OmResponse>(this.client, '/forecast', {
        latitude: lat, longitude: lng, timezone: 'America/Maceio', forecast_days: 7, past_hours: 24,
        current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code,uv_index,surface_pressure,visibility,cloud_cover',
        hourly: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,uv_index_max',
      })
      const latencyMs = Date.now() - start
      const result = this.normalize(raw)
      this.persist(raw, lat, lng, latencyMs).catch((e: unknown) => this.logger.warn('Persist failed', e))
      return result
    } catch (err) {
      await this.db.models.dataSource.update(
        { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
        { where: { id: 'open-meteo' } },
      ).catch(() => null)
      throw err
    }
  }

  private normalize(raw: OmResponse): WeatherForecast {
    const c = raw.current
    const current: WeatherCurrent = {
      temperature: c.temperature_2m, feelsLike: c.apparent_temperature, humidity: c.relative_humidity_2m,
      windSpeed: c.wind_speed_10m, windDirection: c.wind_direction_10m, precipitation: c.precipitation,
      weatherCode: c.weather_code, weatherDescription: WMO[c.weather_code] ?? 'Variável',
      uvIndex: c.uv_index, pressure: c.surface_pressure, visibility: c.visibility / 1000, cloudCover: c.cloud_cover,
      updatedAt: new Date().toISOString(),
    }
    const hourly: WeatherHourly[] = raw.hourly.time.map((time, i) => ({
      time, temperature: raw.hourly.temperature_2m[i] ?? 0, humidity: raw.hourly.relative_humidity_2m[i] ?? 0,
      precipitation: raw.hourly.precipitation[i] ?? 0, windSpeed: raw.hourly.wind_speed_10m[i] ?? 0,
      weatherCode: raw.hourly.weather_code[i] ?? 0,
    }))
    const daily: WeatherDaily[] = raw.daily.time.map((date, i) => ({
      date, temperatureMax: raw.daily.temperature_2m_max[i] ?? 0, temperatureMin: raw.daily.temperature_2m_min[i] ?? 0,
      precipitationSum: raw.daily.precipitation_sum[i] ?? 0, weatherCode: raw.daily.weather_code[i] ?? 0,
      uvIndexMax: raw.daily.uv_index_max[i] ?? 0,
    }))
    return { current, hourly, daily }
  }

  private async persist(raw: OmResponse, lat: number, lng: number, latencyMs: number): Promise<void> {
    const c = raw.current
    await this.db.sequelizeInstance.transaction(async (t) => {
      await this.db.models.weatherSnapshot.create({
        sourceId: 'open-meteo', lat, lng, city: 'Maceió', stateCode: 'AL',
        temperature: c.temperature_2m, feelsLike: c.apparent_temperature, humidity: c.relative_humidity_2m,
        windSpeed: c.wind_speed_10m, windDir: c.wind_direction_10m, precipitation: c.precipitation,
        weatherCode: c.weather_code, uvIndex: c.uv_index, pressure: c.surface_pressure,
        visibility: c.visibility / 1000, cloudCover: c.cloud_cover, rawPayload: raw as unknown as object,
      }, { transaction: t })
      await this.db.models.dataSource.update(
        { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
        { where: { id: 'open-meteo' }, transaction: t },
      )
    })
  }
}

// ─── Controller ───────────────────────────────────────────

@ApiTags('Clima')
@Controller('weather')
export class WeatherController {
  constructor(private readonly service: WeatherService) {}

  @Get('forecast')
  @ApiOperation({ summary: 'Previsão do tempo atual + 7 dias' })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  getForecast(
    @Query('lat') latStr?: string,
    @Query('lng') lngStr?: string,
  ) { return this.service.getForecast(parseOptionalFloat(latStr), parseOptionalFloat(lngStr)) }
}

// ─── Module ───────────────────────────────────────────────

@Module({
  providers: [WeatherService, HttpClientService, CacheService],
  controllers: [WeatherController],
  exports: [WeatherService],
})
export class WeatherModule {}
