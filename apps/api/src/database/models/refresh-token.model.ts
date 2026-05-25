import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript'
import { User } from './user.model'

@Table({ tableName: 'refresh_tokens' })
export class RefreshToken extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, field: 'user_id', allowNull: false })
  declare userId: string

  @Column({ type: DataType.STRING, field: 'token_hash', allowNull: false })
  declare tokenHash: string

  @Column({ type: DataType.DATE, field: 'expires_at', allowNull: false })
  declare expiresAt: Date

  @Column({ type: DataType.DATE, field: 'revoked_at', allowNull: true })
  declare revokedAt?: Date

  @BelongsTo(() => User)
  declare user: User
}
