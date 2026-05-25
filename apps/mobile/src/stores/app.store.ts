import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { UserProfile, Alert } from '@ifal-datahub/types'
import { STORAGE_KEYS } from '@/lib/api/client'

interface AppState {
  // Auth
  user: UserProfile | null
  isAuthenticated: boolean
  setUser: (user: UserProfile | null) => void
  logout: () => Promise<void>

  // Alerts
  alerts: Alert[]
  setAlerts: (alerts: Alert[]) => void
  dismissAlert: (id: string) => void

  // Last refresh
  lastRefreshedAt: number | null
  setLastRefreshed: () => void

  // Push notifications
  pushToken: string | null
  setPushToken: (token: string | null) => void

  // Location (Maceió default)
  lat: number
  lng: number
  cityName: string
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Auth
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: async () => {
        await AsyncStorage.multiRemove([
          STORAGE_KEYS.ACCESS_TOKEN,
          STORAGE_KEYS.REFRESH_TOKEN,
          STORAGE_KEYS.USER_PROFILE,
        ])
        set({ user: null, isAuthenticated: false })
      },

      // Alerts
      alerts: [],
      setAlerts: (alerts) => set({ alerts }),
      dismissAlert: (id) =>
        set((s) => ({
          alerts: s.alerts.map((a) => a.id === id ? { ...a, isActive: false } : a),
        })),

      // Refresh
      lastRefreshedAt: null,
      setLastRefreshed: () => set({ lastRefreshedAt: Date.now() }),

      // Push
      pushToken: null,
      setPushToken: (pushToken) => set({ pushToken }),

      // Location
      lat: -9.6659,
      lng: -35.7350,
      cityName: 'Maceió, AL',
    }),
    {
      name: 'ifal-datahub-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        user: s.user,
        isAuthenticated: s.isAuthenticated,
        pushToken: s.pushToken,
        lat: s.lat,
        lng: s.lng,
        cityName: s.cityName,
      }),
    },
  ),
)
