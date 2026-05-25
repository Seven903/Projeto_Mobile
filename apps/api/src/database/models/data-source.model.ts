import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript'
import { WeatherSnapshot } from './weather-snapshot.model'
import { AirQualityReading } from './air-quality-reading.model'
import { TrafficIncident } from './traffic-incident.model'
import { Alert } from './alert.model'

@Table({ tableName: 'data_sources' })
export class DataSource extends Model {
  @Column({ primaryKey: true })
  declare id: string

  @Column({ allowNull: false })
  declare name: string

  @Column({ type: DataType.STRING, field: 'short_name', allowNull: false })
  declare shortName: string

  @Column({ allowNull: false })
  declare category: string

  @Column({ type: DataType.STRING, field: 'api_endpoint', allowNull: false })
  declare apiEndpoint: string

  @Column({ type: DataType.STRING, field: 'docs_url', allowNull: true })
  declare docsUrl?: string

  @Column({ allowNull: true })
  declare icon?: string

  @Column({ type: DataType.INTEGER, field: 'cache_ttl_sec', defaultValue: 900 })
  declare cacheTtlSec: number

  @Column({ type: DataType.STRING, defaultValue: 'unknown' })
  declare status: string

  @Column({ type: DataType.INTEGER, field: 'latency_ms', allowNull: true })
  declare latencyMs?: number

  @Column({ type: DataType.DATE, field: 'last_success_at', allowNull: true })
  declare lastSuccessAt?: Date

  @Column({ type: DataType.DATE, field: 'last_error_at', allowNull: true })
  declare lastErrorAt?: Date

  @Column({ type: DataType.STRING, field: 'last_error', allowNull: true })
  declare lastError?: string

  @HasMany(() => WeatherSnapshot)
  declare weatherSnapshots: WeatherSnapshot[]

  @HasMany(() => AirQualityReading)
  declare airQualityReadings: AirQualityReading[]

  @HasMany(() => TrafficIncident)
  declare trafficIncidents: TrafficIncident[]

  @HasMany(() => Alert)
  declare alerts: Alert[]
}
