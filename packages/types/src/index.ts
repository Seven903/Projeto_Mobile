// ─── IFAL DataHub · Shared Types ──────────────────────────
// Used by both apps/mobile and apps/api

// ─── Primitives ────────────────────────────────────────────

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'
export type DataSourceStatus = 'online' | 'degraded' | 'offline' | 'unknown'
export type AlertCategory = 'weather' | 'traffic' | 'transport' | 'urban' | 'environment' | 'system'
export type AlertType =
  | 'weather-event' | 'air-quality' | 'traffic-congestion'
  | 'traffic-accident' | 'transport-delay' | 'power-outage'
  | 'flood-risk' | 'system'
export type InsightType = 'correlation' | 'anomaly' | 'trend' | 'prediction' | 'comparison' | 'ranking'
export type UserRole = 'admin' | 'analyst' | 'viewer'

// ─── API Envelope ──────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  meta: { requestId: string; timestamp: string }
}

export interface ApiError {
  statusCode: number
  error: string
  message: string
}

// ─── Auth ──────────────────────────────────────────────────

export interface LoginRequest  { email: string; password: string }
export interface RegisterRequest { email: string; name: string; password: string }
export interface AuthTokens    { accessToken: string; refreshToken: string; expiresIn: number }
export interface RefreshRequest { refreshToken: string }

export interface UserProfile {
  sub: string
  email: string
  name: string
  role: UserRole
  avatarUrl?: string
  createdAt?: string
}

// ─── Weather ───────────────────────────────────────────────

export interface WeatherCurrent {
  temperature: number
  feelsLike: number
  humidity: number
  windSpeed: number
  windDirection: number
  precipitation: number
  weatherCode: number
  weatherDescription: string
  uvIndex: number
  pressure: number
  visibility: number
  cloudCover: number
  updatedAt: string
}

export interface WeatherHourly {
  time: string
  temperature: number
  humidity: number
  precipitation: number
  windSpeed: number
  weatherCode: number
}

export interface WeatherDaily {
  date: string
  temperatureMax: number
  temperatureMin: number
  precipitationSum: number
  weatherCode: number
  uvIndexMax: number
}

export interface WeatherForecast {
  current: WeatherCurrent
  hourly: WeatherHourly[]
  daily: WeatherDaily[]
}

// ─── Air Quality ───────────────────────────────────────────

export type AqiCategory =
  | 'good' | 'moderate' | 'unhealthy-sensitive'
  | 'unhealthy' | 'very-unhealthy' | 'hazardous' | 'unknown'

export interface AirQualityReading {
  aqi: number
  category: AqiCategory
  pm25: number
  pm10: number
  o3: number
  no2: number
  so2: number
  co: number
  stationName: string
  location: GeoLocation
  updatedAt: string
}

// ─── Geo ───────────────────────────────────────────────────

export interface GeoLocation {
  lat: number
  lng: number
  city: string
  state: string
  country: string
}

// ─── Traffic ───────────────────────────────────────────────

export interface TrafficIncident {
  id: string
  type: string
  title: string
  description: string
  severity: Severity
  location?: GeoLocation
  affectedRoads: string[]
  delayMinutes?: number
  lengthKm?: number
  source: string
  startTime: string
  estimatedEndTime?: string
  isActive: boolean
}

// ─── Transport ─────────────────────────────────────────────

export type TransportStatus = 'normal' | 'delayed' | 'suspended' | 'modified'

export interface TransportLine {
  id: string
  code: string
  name: string
  type: string
  origin?: string
  destination?: string
  color?: string
  status: TransportStatus
  averageDelayMinutes: number
}

// ─── Alerts ────────────────────────────────────────────────

export interface Alert {
  id: string
  type: AlertType
  category: AlertCategory
  title: string
  description: string
  severity: Severity
  affectedArea?: string
  source: string
  sourceUrl?: string
  startTime: string
  endTime?: string
  isActive: boolean
  location?: GeoLocation
}

// ─── Insights ──────────────────────────────────────────────

export interface Insight {
  id: string
  type: InsightType
  title: string
  description: string
  severity: Severity
  confidence: number
  relatedEntities: string[]
  generatedAt: string
}

// ─── Data Sources ──────────────────────────────────────────

export interface DataSource {
  id: string
  name: string
  shortName: string
  category: AlertCategory
  status: DataSourceStatus
  latencyMs?: number
  lastSuccessAt?: string
  lastError?: string
  cacheTtlSec: number
  icon: string
  docsUrl: string
}

// ─── Dashboard KPI ─────────────────────────────────────────

export interface KpiData {
  temperature: string
  aqi: number
  aqiCategory: AqiCategory
  activeAlerts: number
  sourcesOnline: number
  sourcesTotal: number
}
