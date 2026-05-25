import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript'
import { DataSource } from './data-source.model'

@Table({ tableName: 'alerts' })
export class Alert extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @Column({ type: DataType.STRING, field: 'external_id', allowNull: true })
  declare externalId?: string

  @Column({ allowNull: false })
  declare type: string

  @Column({ allowNull: false })
  declare category: string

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

  @Column({ type: DataType.STRING, field: 'affected_area', allowNull: true })
  declare affectedArea?: string

  @ForeignKey(() => DataSource)
  @Column({ type: DataType.STRING, field: 'source_id', allowNull: true })
  declare sourceId?: string

  @Column({ type: DataType.STRING, field: 'source_name', allowNull: false })
  declare sourceName: string

  @Column({ type: DataType.STRING, field: 'source_url', allowNull: true })
  declare sourceUrl?: string

  @Column({ type: DataType.BOOLEAN, field: 'is_active', defaultValue: true })
  declare isActive: boolean

  @Column({ type: DataType.DATE, field: 'started_at', defaultValue: DataType.NOW })
  declare startedAt: Date

  @Column({ type: DataType.DATE, field: 'estimated_end_at', allowNull: true })
  declare estimatedEndAt?: Date

  @Column({ type: DataType.DATE, field: 'ended_at', allowNull: true })
  declare endedAt?: Date

  @Column({ type: DataType.JSON, allowNull: true })
  declare metadata?: object

  @BelongsTo(() => DataSource)
  declare source?: DataSource
}
