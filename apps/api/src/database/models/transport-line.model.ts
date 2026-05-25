import { Table, Column, Model, DataType } from 'sequelize-typescript'

@Table({ tableName: 'transport_lines' })
export class TransportLine extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @Column({ allowNull: false })
  declare code: string

  @Column({ allowNull: false })
  declare name: string

  @Column({ defaultValue: 'bus' })
  declare type: string

  @Column({ allowNull: true })
  declare origin?: string

  @Column({ allowNull: true })
  declare destination?: string

  @Column({ allowNull: true })
  declare color?: string

  @Column({ defaultValue: 'normal' })
  declare status: string

  @Column({ type: DataType.INTEGER, field: 'avg_delay_min', defaultValue: 0 })
  declare avgDelayMin: number

  @Column({ type: DataType.STRING, field: 'source_id', allowNull: true })
  declare sourceId?: string
}
