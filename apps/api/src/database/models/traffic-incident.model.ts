import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript'
import { DataSource } from './data-source.model'

@Table({ tableName: 'traffic_incidents' })
export class TrafficIncident extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @Column({ type: DataType.STRING, field: 'external_id', unique: true, allowNull: true })
  declare externalId?: string

  @ForeignKey(() => DataSource)
  @Column({ type: DataType.STRING, field: 'source_id', allowNull: false })
  declare sourceId: string

  @Column({ allowNull: false })
  declare type: string

  @Column({ allowNull: false })
  declare title: string

  @Column({ allowNull: true })
  declare description?: string

  @Column({ allowNull: false })
  declare severity: string

  @Column({ type: DataType.DECIMAL(8, 6), allowNull: true })
  declare lat?: number

  @Column({ type: DataType.DECIMAL(9, 6), allowNull: true })
  declare lng?: number

  @Column({ allowNull: true })
  declare city?: string

  @Column({ type: DataType.JSON, field: 'affected_roads', allowNull: true })
  declare affectedRoads?: string[]

  @Column({ type: DataType.INTEGER, field: 'delay_minutes', allowNull: true })
  declare delayMinutes?: number

  @Column({ type: DataType.DECIMAL(6, 2), field: 'length_km', allowNull: true })
  declare lengthKm?: number

  @Column({ type: DataType.BOOLEAN, field: 'is_active', defaultValue: true })
  declare isActive: boolean

  @Column({ type: DataType.DATE, field: 'started_at', allowNull: false })
  declare startedAt: Date

  @Column({ type: DataType.DATE, field: 'estimated_end_at', allowNull: true })
  declare estimatedEndAt?: Date

  @Column({ type: DataType.DATE, field: 'resolved_at', allowNull: true })
  declare resolvedAt?: Date

  @Column({ type: DataType.JSON, field: 'raw_payload', allowNull: true })
  declare rawPayload?: object

  @BelongsTo(() => DataSource)
  declare source: DataSource
}
