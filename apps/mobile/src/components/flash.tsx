import { useEffect, useRef } from 'react'
import { Animated, Text, StyleSheet } from 'react-native'
import { Colors, Spacing, Radius, Typography } from '@/theme'

interface FlashMessageProps {
  type: 'success' | 'error'
  message: string
  visible: boolean
  onHide?: () => void
}

export function FlashMessage({ type, message, visible, onHide }: FlashMessageProps) {
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => onHide?.())
    }
  }, [visible])

  if (!visible) return null

  return (
    <Animated.View
      style={[
        styles.flash,
        type === 'success' ? styles.flashSuccess : styles.flashError,
        { opacity },
      ]}
    >
      <Text style={styles.flashText}>{message}</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  flash: {
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  flashSuccess: { backgroundColor: '#1a8a3f' },
  flashError: { backgroundColor: Colors.danger },
  flashText: { color: '#fff', fontWeight: '600', fontSize: Typography.sizeSm },
})
