import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript'
import { DataSource } from './data-source.model'

@Table({ tableName: 'air_quality_readings' })
export class AirQualityReading extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @ForeignKey(() => DataSource)
  @Column({ type: DataType.STRING, field: 'source_id', allowNull: false })
  declare sourceId: string

  @Column({ type: DataType.STRING, field: 'station_name', allowNull: false })
  declare stationName: string

  @Column({ type: DataType.DECIMAL(8, 6), allowNull: false })
  declare lat: number

  @Column({ type: DataType.DECIMAL(9, 6), allowNull: false })
  declare lng: number

  @Column({ allowNull: false })
  declare city: string

  @Column({ allowNull: false })
  declare aqi: number

  @Column({ allowNull: false })
  declare category: string

  @Column({ type: DataType.DECIMAL(7, 3), allowNull: true })
  declare pm25?: number

  @Column({ type: DataType.DECIMAL(7, 3), allowNull: true })
  declare pm10?: number

  @Column({ type: DataType.DECIMAL(7, 3), allowNull: true })
  declare o3?: number

  @Column({ type: DataType.DECIMAL(7, 3), allowNull: true })
  declare no2?: number

  @Column({ type: DataType.DECIMAL(7, 3), allowNull: true })
  declare so2?: number

  @Column({ type: DataType.DECIMAL(7, 3), allowNull: true })
  declare co?: number

  @Column({ type: DataType.JSON, field: 'raw_payload', allowNull: true })
  declare rawPayload?: object

  @Column({ type: DataType.DATE, field: 'collected_at', defaultValue: DataType.NOW })
  declare collectedAt: Date

  @BelongsTo(() => DataSource)
  declare source: DataSource
}
