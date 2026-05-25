import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert,
} from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Colors, Typography, Spacing, Radius } from '@/theme'
import { authApi } from '@/lib/api/endpoints'
import { STORAGE_KEYS } from '@/lib/api/client'
import { useAppStore } from '@/stores/app.store'

export default function LoginScreen() {
  const [email, setEmail] = useState('daniel@ifal.edu.br')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const setUser = useAppStore((s) => s.setUser)

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Atenção', 'Preencha e-mail e senha.')
      return
    }

    setLoading(true)
    try {
      const tokens = await authApi.login({ email: email.trim(), password })

      // Persist tokens
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken],
        [STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken],
      ])

      // Fetch user profile
      const profile = await authApi.me()
      setUser({ sub: profile.sub, email: profile.email, name: profile.name ?? profile.email, role: profile.role as never })

      router.replace('/tabs')
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message ?? 'Falha ao autenticar'
      Alert.alert('Erro', message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Logo */}
        <View style={styles.logoSection}>
          <View style={styles.logoBox}>
            <Text style={styles.logoInitials}>IH</Text>
          </View>
          <Text style={styles.logoText}>
            IFAL <Text style={{ color: Colors.brand }}>DataHub</Text>
          </Text>
          <Text style={styles.logoSub}>Dados públicos em tempo real</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.formTitle}>Entrar</Text>

          <View style={styles.field}>
            <Text style={styles.label}>E-mail</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="admin@ifal.edu.br"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
              selectionColor={Colors.brand}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Senha</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={Colors.textTertiary}
              secureTextEntry
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              selectionColor={Colors.brand}
            />
          </View>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#000" />
              : <Text style={styles.btnText}>Entrar</Text>
            }
          </TouchableOpacity>

          <Text style={styles.hint}>
            Admin: daniel@ifal.edu.br / daniel123
          </Text>

          <TouchableOpacity onPress={() => router.push('/auth/register')}>
            <Text style={styles.registerLink}>Não tem conta? Cadastre-se</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>IFAL DataHub v2.0 · CC BY 4.0</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surfaceBase },
  container: { flex: 1, justifyContent: 'space-between', padding: Spacing.lg },

  logoSection: { alignItems: 'center', paddingTop: Spacing['4xl'] },
  logoBox: {
    width: 56, height: 56, borderRadius: Radius.xl,
    backgroundColor: Colors.brand, alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  logoInitials: { fontSize: Typography.sizeLg, fontWeight: '700', color: '#000' },
  logoText: { fontSize: Typography.size2xl, fontWeight: '700', color: Colors.textPrimary },
  logoSub: { fontSize: Typography.sizeSm, color: Colors.textSecondary, marginTop: 4 },

  form: { gap: Spacing.md },
  formTitle: { fontSize: Typography.size2xl, fontWeight: '700', color: Colors.textPrimary },

  field: { gap: 6 },
  label: { fontSize: Typography.sizeXs, fontWeight: '600', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    height: 48,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: Spacing.md,
    fontSize: Typography.sizeMd,
    color: Colors.textPrimary,
  },

  btn: {
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: Colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontSize: Typography.sizeMd, fontWeight: '700', color: '#000' },

  hint: { fontSize: Typography.sizeXs, color: Colors.textTertiary, textAlign: 'center' },
  registerLink: { fontSize: Typography.sizeSm, color: Colors.brand, textAlign: 'center', marginTop: Spacing.sm },
  footer: { fontSize: Typography.size2xs, color: Colors.textTertiary, textAlign: 'center', paddingBottom: Spacing.md },
})
