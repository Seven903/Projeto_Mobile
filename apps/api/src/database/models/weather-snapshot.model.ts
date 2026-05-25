import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript'
import { DataSource } from './data-source.model'

@Table({ tableName: 'weather_snapshots' })
export class WeatherSnapshot extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @ForeignKey(() => DataSource)
  @Column({ type: DataType.STRING, field: 'source_id', allowNull: false })
  declare sourceId: string

  @Column({ type: DataType.DECIMAL(8, 6), allowNull: false })
  declare lat: number

  @Column({ type: DataType.DECIMAL(9, 6), allowNull: false })
  declare lng: number

  @Column({ allowNull: false })
  declare city: string

  @Column({ type: DataType.STRING(2), field: 'state_code', allowNull: false })
  declare stateCode: string

  @Column({ type: DataType.DECIMAL(5, 2), allowNull: true })
  declare temperature?: number

  @Column({ type: DataType.DECIMAL(5, 2), field: 'feels_like', allowNull: true })
  declare feelsLike?: number

  @Column({ type: DataType.INTEGER, allowNull: true })
  declare humidity?: number

  @Column({ type: DataType.DECIMAL(6, 2), field: 'wind_speed', allowNull: true })
  declare windSpeed?: number

  @Column({ type: DataType.INTEGER, field: 'wind_direction', allowNull: true })
  declare windDirection?: number

  @Column({ type: DataType.DECIMAL(6, 2), allowNull: true })
  declare precipitation?: number

  @Column({ type: DataType.INTEGER, field: 'weather_code', allowNull: true })
  declare weatherCode?: number

  @Column({ type: DataType.INTEGER, field: 'uv_index', allowNull: true })
  declare uvIndex?: number

  @Column({ type: DataType.DECIMAL(7, 2), allowNull: true })
  declare pressure?: number

  @Column({ type: DataType.DECIMAL(6, 2), allowNull: true })
  declare visibility?: number

  @Column({ type: DataType.INTEGER, field: 'cloud_cover', allowNull: true })
  declare cloudCover?: number

  @Column({ type: DataType.JSON, field: 'raw_payload', allowNull: true })
  declare rawPayload?: object

  @Column({ type: DataType.DATE, field: 'collected_at', defaultValue: DataType.NOW })
  declare collectedAt: Date

  @BelongsTo(() => DataSource)
  declare source: DataSource
}
