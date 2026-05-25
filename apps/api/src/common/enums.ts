// Local enum constants — mirrors Prisma schema enums.
// Defined here to avoid depending on `prisma generate` at build time.

export const UserRole = {
  admin: 'admin', analyst: 'analyst', viewer: 'viewer',
} as const
export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const SeverityLevel = {
  critical: 'critical', high: 'high', medium: 'medium', low: 'low', info: 'info',
} as const
export type SeverityLevel = (typeof SeverityLevel)[keyof typeof SeverityLevel]

export const DataSourceStatus = {
  online: 'online', degraded: 'degraded', offline: 'offline', unknown: 'unknown',
} as const
export type DataSourceStatus = (typeof DataSourceStatus)[keyof typeof DataSourceStatus]

export const AlertCategory = {
  weather: 'weather', traffic: 'traffic', transport: 'transport',
  urban: 'urban', environment: 'environment', system: 'system',
} as const
export type AlertCategory = (typeof AlertCategory)[keyof typeof AlertCategory]

export const AlertType = {
  weather_event: 'weather-event', air_quality: 'air-quality',
  traffic_congestion: 'traffic-congestion', traffic_accident: 'traffic-accident',
  transport_delay: 'transport-delay', power_outage: 'power-outage',
  flood_risk: 'flood-risk', system: 'system',
} as const
export type AlertType = (typeof AlertType)[keyof typeof AlertType]

export const TransportStatus = {
  normal: 'normal', delayed: 'delayed', suspended: 'suspended', modified: 'modified',
} as const
export type TransportStatus = (typeof TransportStatus)[keyof typeof TransportStatus]

export const InsightType = {
  correlation: 'correlation', anomaly: 'anomaly', trend: 'trend',
  prediction: 'prediction', comparison: 'comparison', ranking: 'ranking',
} as const
export type InsightType = (typeof InsightType)[keyof typeof InsightType]
