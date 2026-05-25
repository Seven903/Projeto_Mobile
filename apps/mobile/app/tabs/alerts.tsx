import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, SectionHeader, SeverityBadge, EmptyState } from '@/components/ui'
import { alertsApi } from '@/lib/api/endpoints'
import { formatRelative, getSeverityColor } from '@/lib/utils'
import type { Alert, AlertCategory } from '@ifal-datahub/types'

const CATEGORY_LABELS: Record<AlertCategory, string> = {
  weather: 'Clima',
  traffic: 'Trânsito',
  transport: 'Transporte',
  urban: 'Urbano',
  environment: 'Ambiente',
  system: 'Sistema',
}

const CATEGORY_ICONS: Record<AlertCategory, string> = {
  weather: 'cloud-outline',
  traffic: 'car-outline',
  transport: 'bus-outline',
  urban: 'business-outline',
  environment: 'leaf-outline',
  system: 'settings-outline',
}

type FilterCategory = AlertCategory | 'all'

export default function AlertsScreen() {
  const [alerts, setAlerts]       = useState<Alert[]>([])
  const [loading, setLoading]     = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter]       = useState<FilterCategory>('all')

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await alertsApi.getAll({ isActive: true, limit: 100 })
      setAlerts(data)
    } catch {
      // keep old data on refresh fail
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const filtered = filter === 'all'
    ? alerts
    : alerts.filter((a) => a.category === filter)

  const categories = Array.from(new Set(alerts.map((a) => a.category))) as AlertCategory[]

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.brand} />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); void load(true) }}
            tintColor={Colors.brand}
            colors={[Colors.brand]}
          />
        }
      >
        <SectionHeader
          title="Alertas"
          subtitle={`${alerts.length} alertas ativos · Maceió e região`}
        />

        {/* Category filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
          <View style={styles.filters}>
            <TouchableOpacity
              style={[styles.chip, filter === 'all' && styles.chipActive]}
              onPress={() => setFilter('all')}
            >
              <Text style={[styles.chipText, filter === 'all' && styles.chipTextActive]}>
                Todos ({alerts.length})
              </Text>
            </TouchableOpacity>
            {categories.map((cat) => {
              const count = alerts.filter((a) => a.category === cat).length
              const isActive = filter === cat
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => setFilter(cat)}
                >
                  <Ionicons
                    name={CATEGORY_ICONS[cat] as never}
                    size={12}
                    color={isActive ? Colors.brand : Colors.textSecondary}
                  />
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {CATEGORY_LABELS[cat]} ({count})
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </ScrollView>

        {/* Alert list */}
        {filtered.length === 0 ? (
          <EmptyState title="Nenhum alerta encontrado" description="Tente outro filtro." />
        ) : (
          <Card padding={0}>
            {filtered.map((alert, i) => (
              <TouchableOpacity
                key={alert.id}
                style={[
                  styles.alertRow,
                  i < filtered.length - 1 && styles.alertBorder,
                ]}
                onPress={() => router.push(`/alert/${alert.id}` as never)}
                activeOpacity={0.7}
              >
                <View style={[styles.severityBar, { backgroundColor: getSeverityColor(alert.severity) }]} />
                <View style={styles.alertBody}>
                  <View style={styles.alertTop}>
                    <Text style={styles.alertTitle} numberOfLines={2}>{alert.title}</Text>
                    <SeverityBadge severity={alert.severity} />
                  </View>
                  <Text style={styles.alertDesc} numberOfLines={2}>{alert.description}</Text>
                  <View style={styles.alertMeta}>
                    <Text style={styles.metaText}>{alert.source}</Text>
                    <View style={styles.metaDot} />
                    <Text style={styles.metaText}>{formatRelative(alert.startTime)}</Text>
                    {alert.affectedArea && (
                      <>
                        <View style={styles.metaDot} />
                        <Text style={[styles.metaText, { flex: 1 }]} numberOfLines={1}>
                          {alert.affectedArea}
                        </Text>
                      </>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={14} color={Colors.textTertiary} style={styles.chevron} />
              </TouchableOpacity>
            ))}
          </Card>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  filtersScroll: { marginHorizontal: -Spacing.base },
  filters: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.base, paddingBottom: Spacing.xs },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: Spacing.sm, paddingVertical: 6,
    borderRadius: Radius.full, borderWidth: 1,
    borderColor: Colors.surfaceBorder, backgroundColor: Colors.surfacePanel,
  },
  chipActive: { borderColor: Colors.brand, backgroundColor: Colors.brandDim },
  chipText: { fontSize: Typography.sizeXs, color: Colors.textSecondary },
  chipTextActive: { color: Colors.brand, fontWeight: '600' },

  alertRow: { flexDirection: 'row', alignItems: 'stretch' },
  alertBorder: { borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  severityBar: { width: 3, borderRadius: 0 },
  alertBody: { flex: 1, padding: Spacing.md, gap: 4 },
  alertTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.sm },
  alertTitle: { flex: 1, fontSize: Typography.sizeSm, fontWeight: '500', color: Colors.textPrimary },
  alertDesc: { fontSize: Typography.sizeXs, color: Colors.textSecondary, lineHeight: 16 },
  alertMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  metaText: { fontSize: Typography.size2xs, color: Colors.textTertiary },
  metaDot: { width: 3, height: 3, borderRadius: 999, backgroundColor: Colors.textTertiary },
  chevron: { alignSelf: 'center', paddingRight: Spacing.sm },
})
