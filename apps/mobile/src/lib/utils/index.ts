import { format, formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Colors, SeverityColors } from '@/theme'
import type { Severity, AqiCategory } from '@ifal-datahub/types'

// ─── Date formatters ───────────────────────────────────────

export function formatDate(date: string | Date, pattern = 'dd/MM HH:mm'): string {
  return format(new Date(date), pattern, { locale: ptBR })
}

export function formatRelative(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { locale: ptBR, addSuffix: true })
}

// ─── Number formatters ─────────────────────────────────────

export function formatTemp(value: number): string {
  return `${value.toFixed(1)}°C`
}

export function formatLatency(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}

// ─── Severity ──────────────────────────────────────────────

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Médio',
  low: 'Baixo',
  info: 'Info',
}

export function getSeverityColor(severity: Severity): string {
  return SeverityColors[severity]
}

export function getSeverityBg(severity: Severity): string {
  const map: Record<Severity, string> = {
    critical: Colors.dangerDim,
    high: 'rgba(255,140,66,0.12)',
    medium: Colors.warningDim,
    low: Colors.infoDim,
    info: Colors.surfacePanel,
  }
  return map[severity]
}

// ─── AQI ───────────────────────────────────────────────────

export const AQI_LABELS: Record<AqiCategory, string> = {
  good: 'Muito Bom',
  moderate: 'Moderado',
  'unhealthy-sensitive': 'Insalubre (sensíveis)',
  unhealthy: 'Insalubre',
  'very-unhealthy': 'Muito Insalubre',
  hazardous: 'Perigoso',
  unknown: 'Desconhecido',
}

export const AQI_COLORS: Record<AqiCategory, string> = {
  good: Colors.aqiGood,
  moderate: Colors.aqiModerate,
  'unhealthy-sensitive': Colors.aqiSensitive,
  unhealthy: Colors.aqiUnhealthy,
  'very-unhealthy': Colors.aqiVeryUnhealthy,
  hazardous: Colors.aqiHazardous,
  unknown: Colors.textTertiary,
}

export function getAqiColor(category: AqiCategory): string {
  return AQI_COLORS[category]
}

// ─── Weather codes (WMO) ───────────────────────────────────

export const WEATHER_CODES: Record<number, { description: string; emoji: string }> = {
  0:  { description: 'Céu limpo',             emoji: '☀️' },
  1:  { description: 'Predomin. limpo',        emoji: '🌤️' },
  2:  { description: 'Parcialmente nublado',   emoji: '⛅' },
  3:  { description: 'Encoberto',              emoji: '☁️' },
  45: { description: 'Neblina',               emoji: '🌫️' },
  51: { description: 'Garoa leve',             emoji: '🌦️' },
  61: { description: 'Chuva leve',             emoji: '🌧️' },
  63: { description: 'Chuva moderada',         emoji: '🌧️' },
  65: { description: 'Chuva forte',            emoji: '⛈️' },
  80: { description: 'Pancadas leves',         emoji: '🌦️' },
  81: { description: 'Pancadas moderadas',     emoji: '🌧️' },
  82: { description: 'Pancadas fortes',        emoji: '⛈️' },
  95: { description: 'Tempestade',             emoji: '⛈️' },
}

export function getWeatherInfo(code: number) {
  return WEATHER_CODES[code] ?? { description: 'Variável', emoji: '🌡️' }
}

// ─── Data source status ────────────────────────────────────

export const SOURCE_STATUS_COLOR: Record<string, string> = {
  online:   Colors.brand,
  degraded: Colors.warning,
  offline:  Colors.danger,
  unknown:  Colors.textTertiary,
}

export const SOURCE_STATUS_LABEL: Record<string, string> = {
  online:   'Online',
  degraded: 'Degradado',
  offline:  'Offline',
  unknown:  'Desconhecido',
}
