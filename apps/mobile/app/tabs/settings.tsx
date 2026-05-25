import React, { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, SectionHeader, Badge } from '@/components/ui'
import { FlashMessage } from '@/components/flash'
import { sourcesApi, exportApi } from '@/lib/api/endpoints'
import { SOURCE_STATUS_COLOR, SOURCE_STATUS_LABEL, formatLatency, formatRelative } from '@/lib/utils'
import { useAppStore } from '@/stores/app.store'
import type { DataSource } from '@ifal-datahub/types'

export default function SettingsScreen() {
  const { user, logout } = useAppStore()
  const [sources, setSources] = useState<DataSource[]>([])
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  const [exportResource, setExportResource] = useState('weather')
  const [exportFormat, setExportFormat] = useState('json')
  const [exportPeriod, setExportPeriod] = useState('7d')
  const [exportLoading, setExportLoading] = useState(false)
  const [exportFlash, setExportFlash] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    sourcesApi.getAll()
      .then(setSources)
      .catch(() => null)
  }, [])

  async function confirmLogout() {
    setShowLogoutConfirm(false)
    await logout()
    router.replace('/auth/login')
  }

  const RESOURCES = [
    { key: 'weather', label: 'Clima', icon: 'cloud-outline' as const },
    { key: 'air-quality', label: 'Qualidade do Ar', icon: 'leaf-outline' as const },
    { key: 'alerts', label: 'Alertas', icon: 'warning-outline' as const },
    { key: 'traffic', label: 'Trânsito', icon: 'car-outline' as const },
    { key: 'transport', label: 'Transporte', icon: 'bus-outline' as const },
    { key: 'insights', label: 'Insights', icon: 'bulb-outline' as const },
  ]

  async function handleExport() {
    setExportLoading(true)
    setExportFlash(null)
    try {
      await exportApi.downloadAndShare(exportResource, exportFormat, exportPeriod)
      setExportFlash({ type: 'success', message: 'Arquivo baixado com sucesso!' })
    } catch {
      setExportFlash({ type: 'error', message: 'Falha ao exportar dados. O recurso pode não estar disponível.' })
    } finally {
      setExportLoading(false)
    }
  }

  const online   = sources.filter((s) => s.status === 'online').length
  const degraded = sources.filter((s) => s.status === 'degraded').length
  const offline  = sources.filter((s) => s.status === 'offline').length

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionHeader title="Configurações" />

        {/* Profile */}
        <SectionHeader title="Perfil" />
        {user && (
          <Card padding={Spacing.base}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(user.name ?? user.email).charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{user.name ?? user.email}</Text>
                <Text style={styles.profileEmail}>{user.email}</Text>
                <View style={styles.roleRow}>
                  <Badge variant={user.role === 'admin' ? 'danger' : user.role === 'analyst' ? 'info' : 'default'}>
                    {user.role === 'admin' ? 'Administrador' : user.role === 'analyst' ? 'Analista' : 'Visualizador'}
                  </Badge>
                </View>
              </View>
            </View>
          </Card>
        )}

        {/* Data sources summary */}
        <SectionHeader title="Fontes de Dados" subtitle={`${online}/${sources.length} online`} />
        <View style={styles.statusSummary}>
          {[
            { label: 'Online',    count: online,   color: Colors.brand },
            { label: 'Degradado', count: degraded, color: Colors.warning },
            { label: 'Offline',   count: offline,  color: Colors.danger },
          ].map((item) => (
            <Card key={item.label} style={styles.statusCard} padding={Spacing.sm}>
              <Text style={[styles.statusCount, { color: item.color }]}>{item.count}</Text>
              <Text style={styles.statusLabel}>{item.label}</Text>
            </Card>
          ))}
        </View>

        {/* Source list */}
        <Card padding={0}>
          {sources.map((source, i) => {
            const statusColor = SOURCE_STATUS_COLOR[source.status] ?? Colors.textTertiary
            const statusLabel = SOURCE_STATUS_LABEL[source.status] ?? 'Desconhecido'
            return (
              <View
                key={source.id}
                style={[styles.sourceRow, i < sources.length - 1 && styles.sourceBorder]}
              >
                <View style={styles.sourceLeft}>
                  <View style={[styles.sourceDot, { backgroundColor: statusColor }]} />
                  <View>
                    <Text style={styles.sourceName}>{source.name}</Text>
                    <Text style={[styles.sourceStatus, { color: statusColor }]}>{statusLabel}</Text>
                  </View>
                </View>
                <View style={styles.sourceRight}>
                  {source.latencyMs !== undefined && (
                    <Text style={[styles.sourceLatency, source.status === 'degraded' && { color: Colors.warning }]}>
                      {formatLatency(source.latencyMs)}
                    </Text>
                  )}
                  <Text style={styles.sourceTtl}>
                    cache {source.cacheTtlSec < 60
                      ? `${source.cacheTtlSec}s`
                      : source.cacheTtlSec < 3600
                      ? `${source.cacheTtlSec / 60}min`
                      : `${source.cacheTtlSec / 3600}h`}
                  </Text>
                </View>
              </View>
            )
          })}
        </Card>

        {/* App info */}
        <SectionHeader title="Sobre o App" />
        <Card padding={Spacing.base}>
          {[
            { label: 'Versão',    value: '2.0.0' },
            { label: 'Plataforma', value: 'React Native + Expo' },
            { label: 'Backend',   value: 'NestJS + SQLite' },
            { label: 'Licença',   value: 'CC BY 4.0' },
            { label: 'Projeto',   value: 'IFAL — Maceió, AL' },
          ].map((item, i, arr) => (
            <View key={item.label} style={[styles.infoRow, i < arr.length - 1 && styles.infoBorder]}>
              <Text style={styles.infoLabel}>{item.label}</Text>
              <Text style={styles.infoValue}>{item.value}</Text>
            </View>
          ))}
        </Card>

        {/* Export */}
        <SectionHeader title="Exportar Dados" />
        <Card padding={Spacing.base} style={styles.exportCard}>
          <FlashMessage
            type={exportFlash?.type ?? 'success'}
            message={exportFlash?.message ?? ''}
            visible={!!exportFlash}
            onHide={() => setExportFlash(null)}
          />

          <Text style={styles.exportLabel}>Recurso</Text>
          <View style={styles.exportOptions}>
            {RESOURCES.map((r) => (
              <TouchableOpacity
                key={r.key}
                style={[styles.exportChip, exportResource === r.key && styles.exportChipActive]}
                onPress={() => setExportResource(r.key)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={r.icon}
                  size={14}
                  color={exportResource === r.key ? Colors.brand : Colors.textTertiary}
                />
                <Text style={[styles.exportChipText, exportResource === r.key && styles.exportChipTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.exportLabel}>Formato</Text>
          <View style={styles.exportOptions}>
            <TouchableOpacity
              style={[styles.exportChip, exportFormat === 'json' && styles.exportChipActive]}
              onPress={() => setExportFormat('json')}
              activeOpacity={0.8}
            >
              <Text style={[styles.exportChipText, exportFormat === 'json' && styles.exportChipTextActive]}>
                JSON
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.exportLabel}>Período</Text>
          <View style={styles.exportOptions}>
            {[
              { key: '7d', label: '7 dias' },
              { key: '30d', label: '30 dias' },
              { key: '90d', label: '90 dias' },
            ].map((p) => (
              <TouchableOpacity
                key={p.key}
                style={[styles.exportChip, exportPeriod === p.key && styles.exportChipActive]}
                onPress={() => setExportPeriod(p.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.exportChipText, exportPeriod === p.key && styles.exportChipTextActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.exportBtn, exportLoading && styles.exportBtnDisabled]}
            onPress={handleExport}
            disabled={exportLoading}
            activeOpacity={0.85}
          >
            {exportLoading
              ? <ActivityIndicator color="#000" />
              : <Text style={styles.exportBtnText}>Baixar</Text>
            }
          </TouchableOpacity>
        </Card>

        {/* Logout */}
        {showLogoutConfirm ? (
          <Card padding={Spacing.base} style={styles.logoutConfirmCard}>
            <Text style={styles.logoutConfirmTitle}>Sair</Text>
            <Text style={styles.logoutConfirmText}>Deseja encerrar sua sessão?</Text>
            <View style={styles.logoutConfirmActions}>
              <TouchableOpacity
                style={styles.logoutConfirmCancel}
                onPress={() => setShowLogoutConfirm(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.logoutConfirmCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutConfirmOk}
                onPress={confirmLogout}
                activeOpacity={0.8}
              >
                <Text style={styles.logoutConfirmOkText}>Sair</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ) : (
          <TouchableOpacity style={styles.logoutBtn} onPress={() => setShowLogoutConfirm(true)} activeOpacity={0.8}>
            <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
            <Text style={styles.logoutText}>Encerrar Sessão</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surfaceBase },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md },

  profileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 999, backgroundColor: Colors.brand, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: Typography.sizeLg, fontWeight: '700', color: '#000' },
  profileInfo: { flex: 1, gap: 2 },
  profileName: { fontSize: Typography.sizeLg, fontWeight: '700', color: Colors.textPrimary },
  profileEmail: { fontSize: Typography.sizeXs, color: Colors.textSecondary, marginBottom: 2 },
  roleRow: { flexDirection: 'row' },

  statusSummary: { flexDirection: 'row', gap: Spacing.sm },
  statusCard: { flex: 1, alignItems: 'center' },
  statusCount: { fontSize: Typography.size2xl, fontWeight: '700' },
  statusLabel: { fontSize: Typography.size2xs, color: Colors.textSecondary },

  sourceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md },
  sourceBorder: { borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  sourceLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  sourceDot: { width: 8, height: 8, borderRadius: 999 },
  sourceName: { fontSize: Typography.sizeSm, fontWeight: '500', color: Colors.textPrimary },
  sourceStatus: { fontSize: Typography.size2xs, marginTop: 1 },
  sourceRight: { alignItems: 'flex-end', gap: 2 },
  sourceLatency: { fontSize: Typography.size2xs, fontFamily: 'Courier', color: Colors.textTertiary },
  sourceTtl: { fontSize: Typography.size2xs, color: Colors.textTertiary },

  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  infoBorder: { borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  infoLabel: { fontSize: Typography.sizeXs, color: Colors.textSecondary },
  infoValue: { fontSize: Typography.sizeXs, fontWeight: '500', color: Colors.textPrimary },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.dangerDim, borderRadius: Radius.xl, padding: Spacing.md,
    borderWidth: 1, borderColor: `${Colors.danger}30`,
  },
  logoutText: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.danger },

  logoutConfirmCard: { gap: Spacing.sm, alignItems: 'center' },
  logoutConfirmTitle: { fontSize: Typography.sizeLg, fontWeight: '700', color: Colors.textPrimary },
  logoutConfirmText: { fontSize: Typography.sizeSm, color: Colors.textSecondary },
  logoutConfirmActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  logoutConfirmCancel: {
    flex: 1, alignItems: 'center', paddingVertical: Spacing.sm,
    borderRadius: Radius.lg, backgroundColor: Colors.surfaceBorder,
  },
  logoutConfirmCancelText: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.textSecondary },
  logoutConfirmOk: {
    flex: 1, alignItems: 'center', paddingVertical: Spacing.sm,
    borderRadius: Radius.lg, backgroundColor: Colors.danger,
  },
  logoutConfirmOkText: { fontSize: Typography.sizeMd, fontWeight: '600', color: '#fff' },

  exportCard: { gap: Spacing.md },
  exportLabel: {
    fontSize: Typography.sizeXs, fontWeight: '600', color: Colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  exportOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  exportChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md,
    borderRadius: Radius.full, backgroundColor: Colors.surfacePanel,
    borderWidth: 1, borderColor: Colors.surfaceBorder,
  },
  exportChipActive: { borderColor: Colors.brand, backgroundColor: Colors.brandDim },
  exportChipText: { fontSize: Typography.sizeXs, color: Colors.textSecondary, fontWeight: '500' },
  exportChipTextActive: { color: Colors.brand },
  exportBtn: {
    height: 44,
    borderRadius: Radius.lg,
    backgroundColor: Colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  exportBtnDisabled: { opacity: 0.6 },
  exportBtnText: { fontSize: Typography.sizeMd, fontWeight: '700', color: '#000' },
})
