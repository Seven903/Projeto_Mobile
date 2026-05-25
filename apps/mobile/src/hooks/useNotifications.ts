import { useEffect } from 'react'
import * as Notifications from 'expo-notifications'
import { useAppStore } from '@/stores/app.store'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

export function useNotifications() {
  useEffect(() => {
    init().catch(() => null)
  }, [])
}

async function init() {
  const { status } = await Notifications.requestPermissionsAsync()
  if (status !== 'granted') return
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync()
    useAppStore.getState().setPushToken(token)
  } catch {
    // Push tokens not supported in all environments (e.g. web without VAPID)
  }
}
