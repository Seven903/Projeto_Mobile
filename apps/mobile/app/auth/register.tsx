import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Typography, Spacing, Radius } from '@/theme'
import { FlashMessage } from '@/components/flash'
import { authApi } from '@/lib/api/endpoints'

export default function RegisterScreen() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [flash, setFlash] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setFlash({ type: 'error', message: 'Preencha todos os campos.' })
      return
    }

    setLoading(true)
    try {
      await authApi.register({ name: name.trim(), email: email.trim(), password })
      setFlash({ type: 'success', message: 'Conta criada com sucesso!' })
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message ?? 'Falha ao cadastrar'
      setFlash({ type: 'error', message })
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Criar Conta</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Flash message */}
        <FlashMessage
          type={flash?.type ?? 'success'}
          message={flash?.message ?? ''}
          visible={!!flash}
          onHide={() => {
            if (flash?.type === 'success') router.replace('/auth/login')
            setFlash(null)
          }}
        />

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Nome</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Seu nome"
              placeholderTextColor={Colors.textTertiary}
              autoCapitalize="words"
              returnKeyType="next"
              selectionColor={Colors.brand}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>E-mail</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="seu@email.com"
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
              autoComplete="new-password"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              selectionColor={Colors.brand}
            />
          </View>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#000" />
              : <Text style={styles.btnText}>Cadastrar</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace('/auth/login')}>
            <Text style={styles.loginLink}>Já tem conta? Entrar</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surfaceBase },
  container: { flex: 1, justifyContent: 'space-between', padding: Spacing.lg },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: Spacing['4xl'], paddingBottom: Spacing.xl,
  },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  backArrow: { fontSize: Typography.size2xl, color: Colors.textPrimary },
  title: { fontSize: Typography.size2xl, fontWeight: '700', color: Colors.textPrimary },

  form: { gap: Spacing.md },
  field: { gap: 6 },
  label: {
    fontSize: Typography.sizeXs, fontWeight: '600', color: Colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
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

  loginLink: { fontSize: Typography.sizeSm, color: Colors.brand, textAlign: 'center', marginTop: Spacing.sm },
})
