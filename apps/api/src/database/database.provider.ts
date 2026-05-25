import { Sequelize } from 'sequelize-typescript'
import { ConfigService } from '@nestjs/config'
import { Logger } from '@nestjs/common'

import { User } from './models/user.model'
import { RefreshToken } from './models/refresh-token.model'
import { DataSource } from './models/data-source.model'
import { WeatherSnapshot } from './models/weather-snapshot.model'
import { AirQualityReading } from './models/air-quality-reading.model'
import { TrafficIncident } from './models/traffic-incident.model'
import { TransportLine } from './models/transport-line.model'
import { Alert } from './models/alert.model'
import { Insight } from './models/insight.model'

export const SEQUELIZE = 'SEQUELIZE'

export const databaseProviders = [
  {
    provide: SEQUELIZE,
    inject: [ConfigService],
    useFactory: async (config: ConfigService) => {
      const logger = new Logger('Database')
      const dbPath = config.get<string>('DATABASE_PATH', './data/datahub.sqlite')

      const sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: dbPath,
        logging: config.get<string>('NODE_ENV') === 'development' ? (msg: string) => logger.debug(msg) : false,
        define: { timestamps: true, underscored: true },
      })

      sequelize.addModels([
        User,
        RefreshToken,
        DataSource,
        WeatherSnapshot,
        AirQualityReading,
        TrafficIncident,
        TransportLine,
        Alert,
        Insight,
      ])

      await sequelize.sync({ alter: true })
      logger.log('SQLite connected')
      return sequelize
    },
  },
]
