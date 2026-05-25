import {
  Injectable, Logger, NotFoundException,
  Controller, Get, Post, Param, Query, Body, UseGuards, Module,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'
import { DatabaseService } from '../../database/database.service'
import { JwtAuthGuard, RolesGuard, Roles } from '../../common/guards/auth.guards'
import { AlertCategory, AlertType, SeverityLevel } from '../../common/enums'
import { Op } from 'sequelize'
import type { Alert } from '@ifal-datahub/types'

function mapSeverity(s: string): string {
  const l = s.toLowerCase()
  if (l.includes('extremo') || l.includes('grande perigo')) return SeverityLevel.critical
  if (l.includes('grande') || l.includes('alto')) return SeverityLevel.high
  if (l.includes('moderado') || l.includes('perigo')) return SeverityLevel.medium
  if (l.includes('observação')) return SeverityLevel.low
  return SeverityLevel.info
}

type AlertRecord = {
  id: string; type: string; category: string; title: string; description?: string | null
  severity: string; affectedArea?: string | null; sourceName: string; sourceUrl?: string | null
  startedAt: Date; estimatedEndAt?: Date | null; isActive: boolean
  lat?: unknown; lng?: unknown; city?: string | null
}

function toDto(r: AlertRecord): Alert {
  return {
    id: r.id, type: r.type as Alert['type'], category: r.category as Alert['category'],
    title: r.title, description: r.description ?? '', severity: r.severity as Alert['severity'],
    affectedArea: r.affectedArea ?? undefined, source: r.sourceName, sourceUrl: r.sourceUrl ?? undefined,
    startTime: r.startedAt.toISOString(), endTime: r.estimatedEndAt?.toISOString(),
    isActive: r.isActive,
    location: r.lat && r.lng ? { lat: Number(r.lat), lng: Number(r.lng), city: r.city ?? 'Maceió', state: 'AL', country: 'BR' } : undefined,
  }
}

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name)
  private readonly client: AxiosInstance
  private readonly TTL = 60

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly db: DatabaseService,
  ) {
    this.client = this.http.createClient({ baseURL: this.config.get('INMET_BASE_URL', 'https://apitempo.inmet.gov.br'), timeoutMs: 12_000 })
  }

  async findAll(opts: { isActive?: boolean; category?: string; limit?: number; offset?: number }): Promise<Alert[]> {
    const { isActive = true, category, limit = 50, offset = 0 } = opts
    const cacheKey = `alerts:${JSON.stringify(opts)}`
    return this.cache.getOrSet(cacheKey, async () => {
      const records = await this.db.models.alert.findAll({
        where: { ...(isActive !== undefined && { isActive }), ...(category && { category: category as never }) },
        order: [['startedAt', 'DESC']],
        limit, offset,
      })
      return records.map(toDto)
    }, this.TTL)
  }

  async findById(id: string): Promise<Alert> {
    const r = await this.db.models.alert.findByPk(id)
    if (!r) throw new NotFoundException(`Alerta ${id} não encontrado`)
    return toDto(r as unknown as AlertRecord)
  }

  async syncFromInmet(): Promise<number> {
    const start = Date.now()
    try {
      const raw = await this.http.getWithRetry<Array<{ id: string; event: string; severity: string; description: string; inicio: string; fim?: string; status: string; area?: { nome: string } }>>(this.client, '/alertas')
      let inserted = 0
      for (const item of raw) {
        const exists = await this.db.models.alert.findOne({ where: { externalId: item.id } })
        if (exists) continue
        await this.db.models.alert.create({
          externalId: item.id, type: AlertType.weather_event, category: AlertCategory.weather,
          title: item.event, description: item.description, severity: mapSeverity(item.severity) as never,
          affectedArea: item.area?.nome, sourceId: 'inmet', sourceName: 'INMET',
          sourceUrl: 'https://alertas2.inmet.gov.br', isActive: item.status === 'Ativo',
          startedAt: new Date(item.inicio), estimatedEndAt: item.fim ? new Date(item.fim) : undefined,
        })
        inserted++
      }
      const latencyMs = Date.now() - start
      await this.db.models.dataSource.update({ status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null }, { where: { id: 'inmet' } })
      await this.cache.del('alerts:*')
      this.logger.log(`INMET sync: ${inserted} novos alertas`)
      return inserted
    } catch (err) {
      await this.db.models.dataSource.update({ status: 'degraded', lastErrorAt: new Date(), lastError: String(err) }, { where: { id: 'inmet' } }).catch(() => null)
      throw err
    }
  }

  async deactivateExpired(): Promise<number> {
    const [count] = await this.db.models.alert.update({ isActive: false, endedAt: new Date() }, { where: { isActive: true, estimatedEndAt: { [Op.lt]: new Date() } } })
    return count
  }
}

@ApiTags('Alertas')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly service: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar alertas com filtros' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAll(
    @Query('isActive') isActiveStr?: string,
    @Query('category') category?: string,
    @Query('limit') limitStr?: string,
    @Query('offset') offsetStr?: string,
  ) {
    const isActive = isActiveStr === undefined ? undefined : isActiveStr === 'true'
    const limit = limitStr ? parseInt(limitStr, 10) : undefined
    const offset = offsetStr ? parseInt(offsetStr, 10) : undefined
    return this.service.findAll({ isActive, category, limit, offset })
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar alerta por ID' })
  findOne(@Param('id') id: string) { return this.service.findById(id) }

  @Post('sync')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'analyst')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sincronizar alertas do INMET' })
  async sync() {
    const inserted = await this.service.syncFromInmet()
    return { inserted, syncedAt: new Date().toISOString() }
  }
}

@Module({
  providers: [AlertsService, HttpClientService, CacheService],
  controllers: [AlertsController],
  exports: [AlertsService],
})
export class AlertsModule {}
