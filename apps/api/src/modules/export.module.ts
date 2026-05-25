import { Injectable, Logger, Controller, Get, Query, Module, Res } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger'
import type { FastifyReply } from 'fastify'
import { DatabaseService } from '../database/database.service'
import { Op } from 'sequelize'

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name)

  constructor(private readonly db: DatabaseService) {}

  async exportCSV(resource: string, format: string, period: string): Promise<{ data: unknown[]; generatedAt: string }> {
    const since = this.parsePeriod(period)
    let data: unknown[] = []
    switch (resource) {
      case 'weather':
        data = await this.db.models.weatherSnapshot.findAll({ where: this.whereSince(since, 'collectedAt'), order: [['collectedAt', 'DESC']], limit: 1000 })
        break
      case 'air-quality':
        data = await this.db.models.airQualityReading.findAll({ where: this.whereSince(since, 'collectedAt'), order: [['collectedAt', 'DESC']], limit: 1000 })
        break
      case 'alerts':
        data = await this.db.models.alert.findAll({ where: this.whereSince(since, 'startedAt'), order: [['startedAt', 'DESC']], limit: 1000 })
        break
      case 'traffic':
        data = await this.db.models.trafficIncident.findAll({ where: this.whereSince(since, 'startedAt'), order: [['startedAt', 'DESC']], limit: 1000 })
        break
      case 'transport':
        data = await this.db.models.transportLine.findAll({ order: [['code', 'ASC']] })
        break
      case 'insights':
        data = await this.db.models.insight.findAll({ where: this.whereSince(since, 'generatedAt'), order: [['generatedAt', 'DESC']], limit: 1000 })
        break
    }
    return { data, generatedAt: new Date().toISOString() }
  }

  private parsePeriod(period: string): Date | null {
    if (!period) return null
    const match = period.match(/^(\d+)([dhw])$/)
    if (!match) return null
    const num = parseInt(match[1]!, 10)
    const unit = match[2]
    const ms = unit === 'd' ? 86_400_000 : unit === 'w' ? 7 * 86_400_000 : 3_600_000
    return new Date(Date.now() - num * ms)
  }

  private whereSince(date: Date | null, field: string): Record<string, unknown> | undefined {
    if (!date) return undefined
    return { [field]: { [Op.gte]: date } }
  }
}

@ApiTags('Exportação')
@Controller('export')
export class ExportController {
  constructor(private readonly service: ExportService) {}

  @Get()
  @ApiOperation({ summary: 'Exportar dados em formato JSON ou CSV' })
  @ApiQuery({ name: 'resource', required: true })
  @ApiQuery({ name: 'format', required: false })
  @ApiQuery({ name: 'period', required: false })
  async exportCSV(
    @Res() reply: FastifyReply,
    @Query('resource') resource: string,
    @Query('format') format = 'json',
    @Query('period') period = '7d',
  ) {
    const result = await this.service.exportCSV(resource, format, period)
    const filename = `${resource}-${new Date().toISOString().slice(0, 10)}.${format === 'csv' ? 'csv' : 'json'}`

    reply.header('Content-Disposition', `attachment; filename="${filename}"`)
    reply.header('Content-Type', format === 'csv' ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8')
    reply.send(result)
  }
}

@Module({
  providers: [ExportService],
  controllers: [ExportController],
  exports: [ExportService],
})
export class ExportModule {}
