import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript'
import { RefreshToken } from './refresh-token.model'

@Table({ tableName: 'users' })
export class User extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare email: string

  @Column({ type: DataType.STRING, allowNull: false })
  declare name: string

  @Column({ type: DataType.STRING, field: 'password_hash', allowNull: false })
  declare passwordHash: string

  @Column({ type: DataType.STRING, defaultValue: 'viewer' })
  declare role: string

  @Column({ type: DataType.STRING, field: 'avatar_url', allowNull: true })
  declare avatarUrl?: string

  @Column({ type: DataType.BOOLEAN, field: 'is_active', defaultValue: true })
  declare isActive: boolean

  @Column({ type: DataType.DATE, field: 'last_login_at', allowNull: true })
  declare lastLoginAt?: Date

  @HasMany(() => RefreshToken)
  declare refreshTokens: RefreshToken[]
}
