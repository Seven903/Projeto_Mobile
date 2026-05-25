import { Table, Column, Model, DataType } from 'sequelize-typescript'

@Table({ tableName: 'insights' })
export class Insight extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @Column({ allowNull: false })
  declare type: string

  @Column({ allowNull: false })
  declare title: string

  @Column({ allowNull: false })
  declare description: string

  @Column({ allowNull: false })
  declare severity: string

  @Column({ type: DataType.DECIMAL(4, 3), allowNull: false })
  declare confidence: number

  @Column({ type: DataType.JSON, field: 'related_entities', allowNull: true })
  declare relatedEntities?: string[]

  @Column({ type: DataType.JSON, allowNull: true })
  declare metadata?: object

  @Column({ type: DataType.DATE, field: 'generated_at', defaultValue: DataType.NOW })
  declare generatedAt: Date

  @Column({ type: DataType.DATE, field: 'expires_at', allowNull: true })
  declare expiresAt?: Date
}
