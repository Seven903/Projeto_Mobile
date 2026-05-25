import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ApiResponse, ApiError } from '@ifal-datahub/types'

// ─── Config ────────────────────────────────────────────────

// Change this to your machine's local IP when testing with Expo Go on a physical device.
// Do NOT use localhost — the phone cannot reach your PC via localhost.
// Find your IP: ipconfig (Windows) → IPv4 Address
const API_BASE_URL = process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:4000'

// ─── Storage keys ──────────────────────────────────────────

export const STORAGE_KEYS = {
  ACCESS_TOKEN: '@ifal:access_token',
  REFRESH_TOKEN: '@ifal:refresh_token',
  USER_PROFILE: '@ifal:user_profile',
} as const

// ─── Axios instance ────────────────────────────────────────

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Request interceptor — inject access token ─────────────

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
  if (token && config.headers) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

// ─── Response interceptor — unwrap envelope + handle 401 ───

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)

    const status = error.response?.status

    // Auto-refresh on 401
    if (status === 401) {
      try {
        const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)
        if (!refreshToken) throw new Error('No refresh token')

        const { data } = await axios.post<{ data: { accessToken: string } }>(
          `${API_BASE_URL}/api/auth/refresh`,
          { refreshToken },
        )

        const newToken = data.data.accessToken
        await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newToken)

        // Retry original request with new token
        if (error.config) {
          error.config.headers['Authorization'] = `Bearer ${newToken}`
          return apiClient.request(error.config)
        }
      } catch {
        await AsyncStorage.multiRemove([
          STORAGE_KEYS.ACCESS_TOKEN,
          STORAGE_KEYS.REFRESH_TOKEN,
          STORAGE_KEYS.USER_PROFILE,
        ])
      }
    }

    const apiError: ApiError = {
      statusCode: status ?? 0,
      error: error.response?.statusText ?? 'NetworkError',
      message: (error.response?.data as { message?: string })?.message ?? error.message,
    }
    return Promise.reject(apiError)
  },
)

// ─── Typed fetch helpers ───────────────────────────────────

export async function get<T>(endpoint: string, params?: Record<string, unknown>): Promise<T> {
  const { data } = await apiClient.get<ApiResponse<T>>(endpoint, { params })
  return data.data
}

export async function post<T>(endpoint: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.post<ApiResponse<T>>(endpoint, body)
  return data.data
}

export async function del<T>(endpoint: string): Promise<T> {
  const { data } = await apiClient.delete<ApiResponse<T>>(endpoint)
  return data.data
}
