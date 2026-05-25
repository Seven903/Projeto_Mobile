import { Sequelize } from 'sequelize-typescript'
import * as argon2 from 'argon2'
import { User } from './models/user.model'
import { RefreshToken } from './models/refresh-token.model'
import { DataSource } from './models/data-source.model'
import { WeatherSnapshot } from './models/weather-snapshot.model'
import { AirQualityReading } from './models/air-quality-reading.model'
import { TrafficIncident } from './models/traffic-incident.model'
import { TransportLine } from './models/transport-line.model'
import { Alert } from './models/alert.model'
import { Insight } from './models/insight.model'

async function main() {
  const dbPath = process.env.DATABASE_PATH || './data/datahub.sqlite'
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: false,
    define: { timestamps: true, underscored: true },
  })

  sequelize.addModels([User, RefreshToken, DataSource, WeatherSnapshot, AirQualityReading, TrafficIncident, TransportLine, Alert, Insight])
  await sequelize.sync()

  const sources = [
    { id: 'open-meteo', name: 'Open-Meteo',      shortName: 'Clima',      category: 'weather',      apiEndpoint: 'https://api.open-meteo.com/v1',          docsUrl: 'https://open-meteo.com/en/docs',                   icon: 'cloud',          cacheTtlSec: 900   },
    { id: 'openaq',     name: 'OpenAQ',           shortName: 'Ar',         category: 'environment',  apiEndpoint: 'https://api.openaq.org/v3',               docsUrl: 'https://docs.openaq.org',                          icon: 'wind',           cacheTtlSec: 3600  },
    { id: 'ibge-geo',   name: 'IBGE Geo',         shortName: 'Geo',        category: 'urban',        apiEndpoint: 'https://servicodados.ibge.gov.br/api/v1', docsUrl: 'https://servicodados.ibge.gov.br/api/docs',        icon: 'map',            cacheTtlSec: 86400 },
    { id: 'inmet',      name: 'INMET',            shortName: 'Alertas',    category: 'weather',      apiEndpoint: 'https://apitempo.inmet.gov.br',           docsUrl: 'https://alertas2.inmet.gov.br',                    icon: 'alert-triangle', cacheTtlSec: 1800  },
    { id: 'waze',       name: 'Waze for Cities',  shortName: 'Transito',   category: 'traffic',      apiEndpoint: 'https://www.waze.com/row-Tilesv3',        docsUrl: 'https://waze.com/en/business/waze-for-cities',     icon: 'car',            cacheTtlSec: 300   },
    { id: 'nominatim',  name: 'Nominatim (OSM)',  shortName: 'Geocoding',  category: 'urban',        apiEndpoint: 'https://nominatim.openstreetmap.org',     docsUrl: 'https://nominatim.org/release-docs/latest',        icon: 'search',         cacheTtlSec: 86400 },
    { id: 'smtt',       name: 'SMTT Maceio',      shortName: 'Transporte', category: 'transport',    apiEndpoint: 'http://api.smtt.mc.gov.br',               docsUrl: 'http://www.smtt.mc.gov.br',                        icon: 'bus',            cacheTtlSec: 600   },
    { id: 'ana',        name: 'ANA',              shortName: 'Hidrologia', category: 'environment',  apiEndpoint: 'https://telemetriaws1.ana.gov.br',        docsUrl: 'https://www.snirh.gov.br',                         icon: 'droplet',        cacheTtlSec: 3600  },
  ]

  for (const s of sources) {
    await DataSource.upsert({ ...s, status: 'unknown' } as any)
  }
  console.log(`  ${sources.length} fontes de dados`)

  const adminEmail = 'daniel@ifal.edu.br'
  const existing = await User.findOne({ where: { email: adminEmail } })
  if (!existing) {
    const passwordHash = await argon2.hash('daniel123', { type: argon2.argon2id })
    await User.create({ email: adminEmail, name: 'Daniel', passwordHash, role: 'admin' })
    console.log(`  Admin criado: ${adminEmail} / daniel123`)
  } else {
    console.log(`  Admin ja existe: ${adminEmail}`)
  }

  console.log('Seed concluido!')
  await sequelize.close()
}

main().catch((e) => { console.error(e); process.exit(1) })
