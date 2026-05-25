import { Injectable, Logger, Controller, Get, Module, ParseFloatPipe, Query } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../common/http-client.service'
import { CacheService } from '../common/cache.service'
import { DatabaseService } from '../database/database.service'
import { ConfigService } from '@nestjs/config'
import { SeverityLevel, InsightType } from '../common/enums'
import type { TrafficIncident, TransportLine, Insight, DataSource } from '@ifal-datahub/types'
import { Op } from 'sequelize'

// ═══════════════════════════════════════════════════════════
//  TRAFFIC
// ═══════════════════════════════════════════════════════════

interface WazeAlert {
  id: number; uuid: string; type: string; subtype: string; severity: number
  location: { x: number; y: number }; street: string; city: string; country: string
  pubMillis: number; reliability: number; reportRating: number; confidence: number
}

interface WazeResponse {
  alerts: WazeAlert[]; trafficItems: unknown[]; users: unknown[]; startTime: number; endTime: number
}

@Injectable()
export class TrafficService {
  private readonly logger = new Logger(TrafficService.name)
  private readonly TTL = 300
  private readonly client: AxiosInstance

  constructor(
    private readonly cache: CacheService,
    private readonly db: DatabaseService,
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
  ) {
    this.client = this.http.createClient({ baseURL: 'https://www.waze.com/live-map/api', timeoutMs: 15_000 })
  }

  async getIncidents(): Promise<TrafficIncident[]> {
    return this.cache.getOrSet('traffic:incidents', () => this.fromDb(), this.TTL)
  }

  async collect(): Promise<number> {
    return this.fetchFromWaze()
  }

  async fetchFromWaze(): Promise<number> {
    const start = Date.now()
    let inserted = 0
    try {
      const raw = await this.http.getWithRetry<WazeResponse>(this.client, '/georss', {
        format: 'json', types: 'alerts', lat: -9.6659, lon: -35.7350, radius: 20,
      })
      const latencyMs = Date.now() - start
      if (raw.alerts) {
        for (const alert of raw.alerts) {
          const exists = await this.db.models.trafficIncident.findOne({ where: { externalId: String(alert.id) } })
          if (exists) continue
          await this.db.models.trafficIncident.create({
            externalId: String(alert.id), sourceId: 'waze',
            type: this.mapWazeType(alert.type),
            title: alert.subtype ?? alert.type,
            description: alert.street ?? undefined,
            severity: this.mapWazeSeverity(alert.severity),
            lat: alert.location.y, lng: alert.location.x,
            city: alert.city ?? 'Maceió',
            isActive: true, startedAt: new Date(alert.pubMillis),
            rawPayload: alert as unknown as object,
          })
          inserted++
        }
      }
      await this.db.models.dataSource.update(
        { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
        { where: { id: 'waze' } },
      )
      if (inserted > 0) await this.cache.del('traffic:incidents')
      this.logger.log(`Waze sync: ${inserted} novos incidentes`)
      return inserted
    } catch (err) {
      await this.db.models.dataSource.update(
        { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
        { where: { id: 'waze' } },
      ).catch(() => null)
      throw err
    }
  }

  private mapWazeType(wazeType: string): string {
    const upper = wazeType.toUpperCase()
    if (upper.includes('ACCIDENT')) return 'accident'
    if (upper.includes('HAZARD')) return 'hazard'
    if (upper.includes('JAM') || upper.includes('CONGESTION')) return 'congestion'
    return 'other'
  }

  private mapWazeSeverity(level: number): string {
    if (level >= 4) return SeverityLevel.critical
    if (level >= 3) return SeverityLevel.high
    if (level >= 2) return SeverityLevel.medium
    if (level >= 1) return SeverityLevel.low
    return SeverityLevel.info
  }

  private async fromDb(): Promise<TrafficIncident[]> {
    const records = await this.db.models.trafficIncident.findAll({
      where: { isActive: true }, order: [['startedAt', 'DESC']], limit: 50,
    })
    return (records as any[]).map((r: {
      id: string; type: string; title: string; description: string | null; severity: string
      lat: unknown; lng: unknown; city: string | null; affectedRoads: string[]
      delayMinutes: number | null; lengthKm: unknown; startedAt: Date
      estimatedEndAt: Date | null; isActive: boolean
    }): TrafficIncident => ({
      id: r.id, type: r.type, title: r.title, description: r.description ?? '',
      severity: r.severity as TrafficIncident['severity'],
      location: r.lat && r.lng ? { lat: Number(r.lat), lng: Number(r.lng), city: r.city ?? 'Maceió', state: 'AL', country: 'BR' } : undefined,
      affectedRoads: r.affectedRoads, delayMinutes: r.delayMinutes ?? undefined,
      lengthKm: r.lengthKm ? Number(r.lengthKm) : undefined,
      source: 'Waze for Cities', startTime: r.startedAt.toISOString(),
      estimatedEndTime: r.estimatedEndAt?.toISOString(), isActive: r.isActive,
    }))
  }
}

@ApiTags('Trânsito')
@Controller('traffic')
export class TrafficController {
  constructor(private readonly service: TrafficService) {}

  @Get('incidents')
  @ApiOperation({ summary: 'Ocorrências de trânsito ativas' })
  getIncidents() { return this.service.getIncidents() }
}

@Module({ providers: [TrafficService, HttpClientService, CacheService], controllers: [TrafficController], exports: [TrafficService] })
export class TrafficModule {}

// ═══════════════════════════════════════════════════════════
//  TRANSPORT
// ═══════════════════════════════════════════════════════════

@Injectable()
export class TransportService {
  private readonly logger = new Logger(TransportService.name)
  private readonly TTL = 600
  private client: AxiosInstance | null = null

  constructor(
    private readonly cache: CacheService,
    private readonly db: DatabaseService,
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
  ) {}

  async getLines(): Promise<TransportLine[]> {
    return this.cache.getOrSet('transport:lines', () => this.fromDb(), this.TTL)
  }

  async collect(): Promise<number> {
    return this.fetchFromSMTT()
  }

  async fetchFromSMTT(): Promise<number> {
    const start = Date.now()
    try {
      const ds = await this.db.models.dataSource.findByPk('smtt') as { apiEndpoint: string } | null
      if (!ds) {
        this.logger.warn('SMTT data source not found in DB')
        return 0
      }
      if (!this.client) {
        this.client = this.http.createClient({ baseURL: ds.apiEndpoint, timeoutMs: 15_000 })
      }
      const raw = await this.http.getWithRetry<unknown[]>(this.client, '/')
      const latencyMs = Date.now() - start
      const items = Array.isArray(raw) ? raw : []
      let inserted = 0
      for (const item of items) {
        const line = item as { code?: string; name?: string; status?: string; origin?: string; destination?: string; color?: string; avgDelayMin?: number }
        if (!line.code) continue
        const exists = await this.db.models.transportLine.findOne({ where: { code: line.code } })
        if (exists) continue
        await this.db.models.transportLine.create({
          code: line.code, name: line.name ?? 'Unknown', type: 'bus',
          origin: line.origin ?? undefined, destination: line.destination ?? undefined,
          color: line.color ?? undefined, status: line.status ?? 'normal',
          avgDelayMin: line.avgDelayMin ?? 0, sourceId: 'smtt',
        })
        inserted++
      }
      await this.db.models.dataSource.update(
        { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
        { where: { id: 'smtt' } },
      )
      if (inserted > 0) await this.cache.del('transport:lines')
      this.logger.log(`SMTT sync: ${inserted} novas linhas`)
      return inserted
    } catch (err) {
      await this.db.models.dataSource.update(
        { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
        { where: { id: 'smtt' } },
      ).catch(() => null)
      return 0
    }
  }

  private async fromDb(): Promise<TransportLine[]> {
    const records = await this.db.models.transportLine.findAll({ order: [['code', 'ASC']] })
    return (records as any[]).map((r: {
      id: string; code: string; name: string; type: string
      origin: string | null; destination: string | null; color: string | null
      status: string; avgDelayMin: number
    }): TransportLine => ({
      id: r.id, code: r.code, name: r.name, type: r.type,
      origin: r.origin ?? undefined, destination: r.destination ?? undefined,
      color: r.color ?? undefined, status: r.status as TransportLine['status'],
      averageDelayMinutes: r.avgDelayMin,
    }))
  }
}

@ApiTags('Transporte Público')
@Controller('transport')
export class TransportController {
  constructor(private readonly service: TransportService) {}

  @Get('lines')
  @ApiOperation({ summary: 'Linhas de ônibus e status' })
  getLines() { return this.service.getLines() }
}

@Module({ providers: [TransportService, HttpClientService, CacheService], controllers: [TransportController], exports: [TransportService] })
export class TransportModule {}

// ═══════════════════════════════════════════════════════════
//  INSIGHTS
// ═══════════════════════════════════════════════════════════

function mean(arr: number[]): number { return arr.length ? arr.reduce((s: number, v: number) => s + v, 0) / arr.length : 0 }
function stdDev(arr: number[]): number { const m = mean(arr); return Math.sqrt(mean(arr.map((v: number) => (v - m) ** 2))) }
function pearsonR(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length); if (n < 2) return 0
  const xsl = xs.slice(0, n), ysl = ys.slice(0, n), mx = mean(xsl), my = mean(ysl)
  const num = xsl.reduce((s: number, x: number, i: number) => s + (x - mx) * ((ysl[i] ?? 0) - my), 0)
  const den = Math.sqrt(xsl.reduce((s: number, x: number) => s + (x - mx) ** 2, 0) * ysl.reduce((s: number, y: number) => s + (y - my) ** 2, 0))
  return den === 0 ? 0 : num / den
}

interface GeneratedInsight { type: string; title: string; description: string; severity: string; confidence: number; relatedEntities: string[] }

@Injectable()
export class InsightsService {
  private readonly TTL = 1800
  constructor(private readonly cache: CacheService, private readonly db: DatabaseService) {}

  async getAll(): Promise<Insight[]> {
    return this.cache.getOrSet('insights:all', () => this.fromDb(), this.TTL)
  }

  async generate(): Promise<number> {
    const insights: GeneratedInsight[] = []
    try {
      insights.push(
        ...await this.correlation(),
        ...await this.anomaly(),
        ...await this.trend(),
        ...await this.prediction(),
        ...await this.comparison(),
        ...await this.ranking(),
      )
    } catch { /* non-fatal */ }
    let saved = 0
    for (const ins of insights) {
      await this.db.models.insight.create({ ...ins, expiresAt: new Date(Date.now() + 24 * 3_600_000) })
      saved++
    }
    await this.cache.del('insights:all')
    return saved
  }

  private async correlation(): Promise<GeneratedInsight[]> {
    const since = new Date(Date.now() - 30 * 86_400_000)
    const [snaps, incs] = await Promise.all([
      this.db.models.weatherSnapshot.findAll({ where: { collectedAt: { [Op.gte]: since } }, limit: 720, order: [['collectedAt', 'ASC']] }),
      this.db.models.trafficIncident.findAll({ where: { startedAt: { [Op.gte]: since } } }),
    ])
    if (snaps.length < 10 || incs.length < 5) return []
    const byDay = new Map<string, { prec: number; inc: number }>()
    for (const s of snaps) {
      const d = s.collectedAt.toISOString().slice(0, 10)
      const p = byDay.get(d) ?? { prec: 0, inc: 0 }
      p.prec = Math.max(p.prec, Number(s.precipitation ?? 0)); byDay.set(d, p)
    }
    for (const i of incs) {
      const d = i.startedAt.toISOString().slice(0, 10)
      const p = byDay.get(d) ?? { prec: 0, inc: 0 }; p.inc++; byDay.set(d, p)
    }
    const days = Array.from(byDay.values())
    const r = pearsonR(days.map((d) => d.prec), days.map((d) => d.inc))
    if (Math.abs(r) < 0.3) return []
    return [{ type: InsightType.correlation, title: 'Correlação: chuva × incidentes de trânsito', description: `r=${r.toFixed(2)} — dias com mais chuva apresentam ${Math.round(Math.abs(r)*100)}% mais incidentes.`, severity: r > 0.6 ? SeverityLevel.high : SeverityLevel.medium, confidence: Math.min(Math.abs(r) + 0.1, 0.99), relatedEntities: ['open-meteo', 'waze'] }]
  }

  private async anomaly(): Promise<GeneratedInsight[]> {
    const readings = await this.db.models.airQualityReading.findAll({ order: [['collectedAt', 'DESC']], limit: 60 })
    if (readings.length < 10) return []
    const recent = readings[0]; if (!recent) return []
    const hist = readings.slice(1).map((r: { aqi: number }) => r.aqi)
    const m = mean(hist), sd = stdDev(hist)
    if (Math.abs(recent.aqi - m) <= 2 * sd) return []
    const pct = Math.round(Math.abs(recent.aqi - m) / m * 100)
    const better = recent.aqi < m
    return [{ type: InsightType.anomaly, title: `Anomalia IQA: ${better ? 'abaixo' : 'acima'} da média`, description: `IQA ${recent.aqi} está ${pct}% ${better ? 'abaixo' : 'acima'} da média histórica (${m.toFixed(0)}).`, severity: better ? SeverityLevel.info : SeverityLevel.medium, confidence: Math.min(0.65 + pct / 200, 0.95), relatedEntities: ['openaq'] }]
  }

  private async trend(): Promise<GeneratedInsight[]> {
    const snaps = await this.db.models.weatherSnapshot.findAll({ where: { temperature: { [Op.ne]: null }, collectedAt: { [Op.gte]: new Date(Date.now() - 28 * 86_400_000) } }, order: [['collectedAt', 'ASC']], limit: 200 })
    if (snaps.length < 20) return []
    const temps = (snaps as any[]).map((s: { temperature: unknown }) => Number(s.temperature))
    const xs = snaps.map((_: unknown, i: number) => i)
    const mx = mean(xs), my = mean(temps)
    const num = xs.reduce((s: number, x: number, i: number) => s + (x - mx) * ((temps[i] ?? 0) - my), 0)
    const den = xs.reduce((s: number, x: number) => s + (x - mx) ** 2, 0)
    const slope = (den !== 0 ? num / den : 0) * 96
    if (Math.abs(slope) < 0.1) return []
    return [{ type: InsightType.trend, title: `Temperatura ${slope > 0 ? 'em alta' : 'em queda'}`, description: `Variação de ${slope > 0 ? '+' : ''}${slope.toFixed(2)}°C/dia nas últimas 4 semanas.`, severity: Math.abs(slope) > 0.5 ? SeverityLevel.medium : SeverityLevel.info, confidence: Math.min(0.7 + Math.abs(slope) / 5, 0.95), relatedEntities: ['open-meteo'] }]
  }

  private async prediction(): Promise<GeneratedInsight[]> {
    const snaps = await this.db.models.weatherSnapshot.findAll({
      where: { temperature: { [Op.ne]: null } },
      order: [['collectedAt', 'DESC']],
      limit: 48,
    })
    if (snaps.length < 10) return []
    const temps = (snaps as any[]).map((s: { temperature: unknown }) => Number(s.temperature)).reverse()
    const n = temps.length
    const xs = temps.map((_: number, i: number) => i)
    const mx = mean(xs), my = mean(temps)
    const num = xs.reduce((s: number, x: number, i: number) => s + (x - mx) * ((temps[i] ?? 0) - my), 0)
    const den = xs.reduce((s: number, x: number) => s + (x - mx) ** 2, 0)
    const slope = den !== 0 ? num / den : 0
    const intercept = my - slope * mx
    const nextTemp = intercept + slope * n
    const lastTemp = temps[n - 1] ?? 0
    const diff = nextTemp - lastTemp
    return [{
      type: InsightType.prediction,
      title: `Previsão: temperatura ${diff > 0 ? 'subirá' : 'cairá'} nas próximas 24h`,
      description: `Tendência de ${diff > 0 ? '+' : ''}${diff.toFixed(2)}°C com base nos últimos ${n} registros. Previsão: ${nextTemp.toFixed(1)}°C.`,
      severity: Math.abs(diff) > 3 ? SeverityLevel.medium : SeverityLevel.info,
      confidence: Math.min(0.5 + Math.abs(slope) * 10, 0.85),
      relatedEntities: ['open-meteo'],
    }]
  }

  private async comparison(): Promise<GeneratedInsight[]> {
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 86_400_000)
    const [current, lastWeek] = await Promise.all([
      this.db.models.weatherSnapshot.findAll({ where: { collectedAt: { [Op.gte]: new Date(now.getTime() - 3_600_000) } }, limit: 10 }),
      this.db.models.weatherSnapshot.findAll({ where: { collectedAt: { [Op.between]: [weekAgo, new Date(weekAgo.getTime() + 3_600_000)] } }, limit: 10 }),
    ])
    if (!current.length || !lastWeek.length) return []
    const curAvg = mean((current as any[]).map((s: { temperature: unknown }) => Number(s.temperature)))
    const lastAvg = mean((lastWeek as any[]).map((s: { temperature: unknown }) => Number(s.temperature)))
    const diff = curAvg - lastAvg
    return [{
      type: InsightType.comparison,
      title: `Comparação: temperatura ${diff > 0 ? 'mais alta' : 'mais baixa'} que semana passada`,
      description: `Média atual ${curAvg.toFixed(1)}°C vs ${lastAvg.toFixed(1)}°C na mesma hora da semana passada (diferença de ${diff > 0 ? '+' : ''}${diff.toFixed(1)}°C).`,
      severity: Math.abs(diff) > 5 ? SeverityLevel.medium : SeverityLevel.info,
      confidence: 0.7,
      relatedEntities: ['open-meteo'],
    }]
  }

  private async ranking(): Promise<GeneratedInsight[]> {
    const sources = await this.db.models.dataSource.findAll({ order: [['latencyMs', 'ASC']] })
    if (sources.length < 2) return []
    const ranked = (sources as any[]).map((s: { id: string; name: string; status: string; latencyMs: number | null }) => ({
      id: s.id, name: s.name, status: s.status, latency: s.latencyMs ?? 9999,
    }))
    const best = ranked[0]!; const worst = ranked[ranked.length - 1]!
    const online = ranked.filter((s: { status: string }) => s.status === 'online').length
    return [{
      type: InsightType.ranking,
      title: 'Ranking de fontes de dados',
      description: `Melhor: ${best.name} (${best.latency}ms, ${best.status}). Pior: ${worst.name} (${worst.latency}ms, ${worst.status}). Online: ${online}/${ranked.length}.`,
      severity: worst.status === 'online' ? SeverityLevel.info : SeverityLevel.medium,
      confidence: 0.85,
      relatedEntities: ranked.map((s: { id: string }) => s.id),
    }]
  }

  private async fromDb(): Promise<Insight[]> {
    const records = await this.db.models.insight.findAll({ where: { [Op.or]: [{ expiresAt: null }, { expiresAt: { [Op.gt]: new Date() } }] }, order: [['generatedAt', 'DESC']], limit: 20 })
    return (records as any[]).map((r: { id: string; type: string; title: string; description: string; severity: string; confidence: unknown; relatedEntities: string[]; generatedAt: Date }): Insight => ({
      id: r.id, type: r.type as Insight['type'], title: r.title, description: r.description,
      severity: r.severity as Insight['severity'], confidence: Number(r.confidence),
      relatedEntities: r.relatedEntities, generatedAt: r.generatedAt.toISOString(),
    }))
  }
}

@ApiTags('Insights')
@Controller('insights')
export class InsightsController {
  constructor(private readonly service: InsightsService) {}

  @Get()
  @ApiOperation({ summary: 'Insights gerados automaticamente' })
  getAll() { return this.service.getAll() }
}

@Module({ providers: [InsightsService, CacheService], controllers: [InsightsController], exports: [InsightsService] })
export class InsightsModule {}

// ═══════════════════════════════════════════════════════════
//  DATA SOURCES
// ═══════════════════════════════════════════════════════════

@Injectable()
export class DataSourcesService {
  constructor(private readonly db: DatabaseService, private readonly cache: CacheService) {}

  async findAll(): Promise<DataSource[]> {
    return this.cache.getOrSet('sources:all', async () => {
      const records = await this.db.models.dataSource.findAll({ order: [['name', 'ASC']] })
      return (records as any[]).map((r: {
        id: string; name: string; shortName: string; category: string; status: string
        latencyMs: number | null; lastSuccessAt: Date | null; lastError: string | null
        cacheTtlSec: number; icon: string | null; docsUrl: string | null
      }): DataSource => ({
        id: r.id, name: r.name, shortName: r.shortName, category: r.category as DataSource['category'],
        status: r.status as DataSource['status'], latencyMs: r.latencyMs ?? undefined,
        lastSuccessAt: r.lastSuccessAt?.toISOString(), lastError: r.lastError ?? undefined,
        cacheTtlSec: r.cacheTtlSec, icon: r.icon ?? '', docsUrl: r.docsUrl ?? '',
      }))
    }, 30)
  }
}

@ApiTags('Fontes de Dados')
@Controller('sources')
export class DataSourcesController {
  constructor(private readonly service: DataSourcesService) {}

  @Get()
  @ApiOperation({ summary: 'Status de todas as fontes de dados' })
  findAll() { return this.service.findAll() }

  @Get('health')
  @ApiOperation({ summary: 'Resumo de saúde das fontes' })
  async health() {
    const sources = await this.service.findAll()
    const online = sources.filter((s) => s.status === 'online').length
    const degraded = sources.filter((s) => s.status === 'degraded').length
    const offline = sources.filter((s) => s.status === 'offline').length
    return { total: sources.length, online, degraded, offline, healthPct: Math.round((online / sources.length) * 100) }
  }
}

@Module({ providers: [DataSourcesService, CacheService], controllers: [DataSourcesController], exports: [DataSourcesService] })
export class DataSourcesModule {}
