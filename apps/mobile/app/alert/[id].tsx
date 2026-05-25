import React, { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, Linking,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, SeverityBadge, Badge } from '@/components/ui'
import { alertsApi } from '@/lib/api/endpoints'
import { formatDate, formatRelative, getSeverityColor, getSeverityBg, SEVERITY_LABELS } from '@/lib/utils'
import type { Alert } from '@ifal-datahub/types'

const CATEGORY_LABELS: Record<string, string> = {
  weather: 'Clima', traffic: 'Trânsito', transport: 'Transporte',
  urban: 'Urbano', environment: 'Ambiente', system: 'Sistema',
}

export default function AlertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [alert, setAlert]   = useState<Alert | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(false)

  useEffect(() => {
    if (!id) return
    alertsApi.getById(id)
      .then(setAlert)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.brand} />
        </View>
      </SafeAreaView>
    )
  }

  if (error || !alert) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <View style={styles.center}>
          <Text style={styles.errorText}>Alerta não encontrado.</Text>
        </View>
      </SafeAreaView>
    )
  }

  const sevColor = getSeverityColor(alert.severity)
  const sevBg    = getSeverityBg(alert.severity)

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalhe do Alerta</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Severity band */}
        <View style={[styles.severityBand, { backgroundColor: sevBg, borderColor: `${sevColor}30` }]}>
          <View style={[styles.severityDot, { backgroundColor: sevColor }]} />
          <Text style={[styles.severityText, { color: sevColor }]}>
            {SEVERITY_LABELS[alert.severity]} — {CATEGORY_LABELS[alert.category] ?? alert.category}
          </Text>
          <SeverityBadge severity={alert.severity} />
        </View>

        {/* Title */}
        <Text style={styles.title}>{alert.title}</Text>

        {/* Description */}
        <Card padding={Spacing.base}>
          <Text style={styles.sectionLabel}>Descrição</Text>
          <Text style={styles.description}>{alert.description}</Text>
        </Card>

        {/* Metadata */}
        <Card padding={Spacing.base}>
          <Text style={styles.sectionLabel}>Informações</Text>
          {[
            { label: 'Fonte',        value: alert.source },
            { label: 'Categoria',    value: CATEGORY_LABELS[alert.category] ?? alert.category },
            { label: 'Severidade',   value: SEVERITY_LABELS[alert.severity] },
            { label: 'Status',       value: alert.isActive ? 'Ativo' : 'Encerrado' },
            { label: 'Início',       value: formatDate(alert.startTime, 'dd/MM/yyyy HH:mm') },
            ...(alert.endTime ? [{ label: 'Encerramento', value: formatDate(alert.endTime, 'dd/MM/yyyy HH:mm') }] : []),
            ...(alert.affectedArea ? [{ label: 'Área afetada', value: alert.affectedArea }] : []),
          ].map((item) => (
            <View key={item.label} style={styles.metaRow}>
              <Text style={styles.metaLabel}>{item.label}</Text>
              <Text style={styles.metaValue}>{item.value}</Text>
            </View>
          ))}
        </Card>

        {/* Location */}
        {alert.location && (
          <Card padding={Spacing.base}>
            <Text style={styles.sectionLabel}>Localização</Text>
            <Text style={styles.coordText}>
              {alert.location.city}, {alert.location.state} — {alert.location.lat.toFixed(4)}°, {alert.location.lng.toFixed(4)}°
            </Text>
          </Card>
        )}

        {/* Source link */}
        {alert.sourceUrl && (
          <TouchableOpacity
            style={styles.sourceLink}
            onPress={() => Linking.openURL(alert.sourceUrl!)}
            activeOpacity={0.8}
          >
            <Ionicons name="open-outline" size={14} color={Colors.brand} />
            <Text style={styles.sourceLinkText}>Ver fonte original</Text>
          </TouchableOpacity>
        )}

        {/* Timestamp */}
        <Text style={styles.timestamp}>Atualizado {formatRelative(alert.startTime)}</Text>

        <View style={{ height: Spacing['2xl'] }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surfaceBase },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: Colors.textSecondary, fontSize: Typography.sizeMd },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md, backgroundColor: Colors.surfacePanel },
  headerTitle: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.textPrimary },

  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md },

  severityBand: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    padding: Spacing.sm, borderRadius: Radius.lg, borderWidth: 1,
  },
  severityDot: { width: 8, height: 8, borderRadius: 999 },
  severityText: { flex: 1, fontSize: Typography.sizeXs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

  title: { fontSize: Typography.sizeXl, fontWeight: '700', color: Colors.textPrimary, lineHeight: 28 },

  sectionLabel: { fontSize: Typography.size2xs, fontWeight: '600', color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  description: { fontSize: Typography.sizeSm, color: Colors.textSecondary, lineHeight: 20 },

  metaRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  metaLabel: { fontSize: Typography.sizeXs, color: Colors.textSecondary },
  metaValue: { fontSize: Typography.sizeXs, fontWeight: '500', color: Colors.textPrimary, flex: 1, textAlign: 'right' },

  coordText: { fontSize: Typography.sizeXs, color: Colors.textSecondary, fontFamily: 'Courier' },

  sourceLink: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', padding: Spacing.md, borderRadius: Radius.lg, backgroundColor: Colors.brandDim, borderWidth: 1, borderColor: `${Colors.brand}30` },
  sourceLinkText: { fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.brand },

  timestamp: { fontSize: Typography.size2xs, color: Colors.textTertiary, textAlign: 'center' },
})
