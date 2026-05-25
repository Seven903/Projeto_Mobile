import { Injectable, Logger, OnModuleInit, Inject } from '@nestjs/common'
import { Sequelize } from 'sequelize-typescript'
import { SEQUELIZE } from './database.provider'
import { User } from './models/user.model'
import { RefreshToken } from './models/refresh-token.model'
import { DataSource } from './models/data-source.model'
import { WeatherSnapshot } from './models/weather-snapshot.model'
import { AirQualityReading } from './models/air-quality-reading.model'
import { TrafficIncident } from './models/traffic-incident.model'
import { TransportLine } from './models/transport-line.model'
import { Alert } from './models/alert.model'
import { Insight } from './models/insight.model'

@Injectable()
export class DatabaseService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseService.name)

  constructor(@Inject(SEQUELIZE) private readonly sequelize: Sequelize) {}

  get models() {
    return {
      user: User,
      refreshToken: RefreshToken,
      dataSource: DataSource,
      weatherSnapshot: WeatherSnapshot,
      airQualityReading: AirQualityReading,
      trafficIncident: TrafficIncident,
      transportLine: TransportLine,
      alert: Alert,
      insight: Insight,
    }
  }

  get sequelizeInstance() {
    return this.sequelize
  }

  async onModuleInit() {
    this.logger.log('SQLite connected')
  }

  async healthCheck() {
    try {
      await this.sequelize.authenticate()
      return true
    } catch {
      return false
    }
  }
}
