import { get, post, apiClient } from './client'
import type {
  WeatherForecast,
  AirQualityReading,
  Alert,
  TrafficIncident,
  TransportLine,
  Insight,
  DataSource,
  KpiData,
  AuthTokens,
  LoginRequest,
  RegisterRequest,
} from '@ifal-datahub/types'

// ─── Auth ──────────────────────────────────────────────────

export const authApi = {
  login: (body: LoginRequest) => post<AuthTokens>('/auth/login', body),
  register: (body: RegisterRequest) => post<AuthTokens>('/auth/register', body),
  refresh: (refreshToken: string) => post<{ accessToken: string; expiresIn: number }>('/auth/refresh', { refreshToken }),
  me: () => get<{ sub: string; email: string; name: string; role: string; avatarUrl?: string; createdAt?: string }>('/auth/me'),
}

// ─── Weather ───────────────────────────────────────────────

export const weatherApi = {
  getForecast: (lat?: number, lng?: number) =>
    get<WeatherForecast>('/weather/forecast', lat && lng ? { lat, lng } : undefined),
}

// ─── Air Quality ───────────────────────────────────────────

export const airQualityApi = {
  getCurrent: (lat?: number, lng?: number) =>
    get<AirQualityReading>('/air-quality/current', lat && lng ? { lat, lng } : undefined),
}

// ─── Alerts ────────────────────────────────────────────────

export const alertsApi = {
  getAll: (params?: { isActive?: boolean; category?: string; limit?: number }) =>
    get<Alert[]>('/alerts', params as Record<string, unknown>),
  getById: (id: string) => get<Alert>(`/alerts/${id}`),
}

// ─── Traffic ───────────────────────────────────────────────

export const trafficApi = {
  getIncidents: () => get<TrafficIncident[]>('/traffic/incidents'),
}

// ─── Transport ─────────────────────────────────────────────

export const transportApi = {
  getLines: () => get<TransportLine[]>('/transport/lines'),
}

// ─── Insights ──────────────────────────────────────────────

export const insightsApi = {
  getAll: () => get<Insight[]>('/insights'),
}

// ─── Data Sources ──────────────────────────────────────────

export const sourcesApi = {
  getAll: () => get<DataSource[]>('/sources'),
  getHealth: () => get<{ total: number; online: number; degraded: number; offline: number; healthPct: number }>('/sources/health'),
}

// ─── Export ────────────────────────────────────────────────

import * as FileSystem from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { STORAGE_KEYS } from './client'

export const exportApi = {
  getData: (resource: string, format: string, period: string) =>
    get<{ data: unknown[]; generatedAt: string }>(`/export?resource=${resource}&format=${format}&period=${period}`),

  downloadAndShare: async (resource: string, format: string, period: string): Promise<string> => {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
    const ext = format === 'csv' ? 'csv' : 'json'
    const filename = `${resource}-export.${ext}`
    const uri = `${apiClient.defaults.baseURL}/export?resource=${resource}&format=${format}&period=${period}`

    const download = await FileSystem.downloadAsync(uri, `${FileSystem.cacheDirectory}${filename}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(download.uri, { mimeType: format === 'csv' ? 'text/csv' : 'application/json' })
    }

    return download.uri
  },
}

// ─── Dashboard KPIs ────────────────────────────────────────

export async function getDashboardKpis(): Promise<KpiData> {
  const [weather, air, alerts] = await Promise.allSettled([
    weatherApi.getForecast(),
    airQualityApi.getCurrent(),
    alertsApi.getAll({ isActive: true }),
  ])

  const w = weather.status === 'fulfilled' ? weather.value : null
  const a = air.status === 'fulfilled' ? air.value : null
  const al = alerts.status === 'fulfilled' ? alerts.value : []

  return {
    temperature: w ? `${w.current.temperature}°C` : 'N/D',
    aqi: a?.aqi ?? 0,
    aqiCategory: a?.category ?? 'unknown',
    activeAlerts: al.length,
    sourcesOnline: 0,
    sourcesTotal: 0,
  }
}
