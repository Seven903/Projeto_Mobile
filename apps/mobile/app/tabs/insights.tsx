import React, { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, SectionHeader, EmptyState, SeverityBadge } from '@/components/ui'
import { insightsApi } from '@/lib/api/endpoints'
import { formatRelative, getSeverityColor } from '@/lib/utils'
import type { Insight, InsightType } from '@ifal-datahub/types'

const TYPE_ICONS: Record<InsightType, { name: string; color: string }> = {
  correlation: { name: 'git-merge-outline', color: Colors.brand },
  anomaly:     { name: 'flash-outline',     color: Colors.warning },
  trend:       { name: 'trending-up-outline', color: Colors.info },
  prediction:  { name: 'bulb-outline',      color: Colors.brand },
  comparison:  { name: 'stats-chart-outline', color: Colors.info },
  ranking:     { name: 'trophy-outline',    color: Colors.warning },
}

const TYPE_LABELS: Record<InsightType, string> = {
  correlation: 'Correlação',
  anomaly:     'Anomalia',
  trend:       'Tendência',
  prediction:  'Previsão',
  comparison:  'Comparação',
  ranking:     'Ranking',
}

export default function InsightsScreen() {
  const [insights, setInsights] = useState<Insight[]>([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    insightsApi.getAll()
      .then(setInsights)
      .catch(() => null)
      .finally(() => setLoading(false))
  }, [])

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
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionHeader
          title="Insights IA"
          subtitle="Correlações, anomalias e tendências detectadas automaticamente"
        />

        {insights.length === 0 ? (
          <EmptyState
            title="Nenhum insight disponível"
            description="Os insights são gerados a cada 6 horas com base nos dados coletados."
          />
        ) : (
          insights.map((insight) => {
            const typeInfo = TYPE_ICONS[insight.type]
            const confidencePct = Math.round(insight.confidence * 100)
            return (
              <Card key={insight.id} style={styles.insightCard} padding={Spacing.base}>
                {/* Header */}
                <View style={styles.insightHeader}>
                  <View style={[styles.typeIcon, { backgroundColor: `${typeInfo.color}18` }]}>
                    <Ionicons name={typeInfo.name as never} size={16} color={typeInfo.color} />
                  </View>
                  <View style={styles.insightMeta}>
                    <Text style={[styles.typeLabel, { color: typeInfo.color }]}>
                      {TYPE_LABELS[insight.type]}
                    </Text>
                    <Text style={styles.timestamp}>{formatRelative(insight.generatedAt)}</Text>
                  </View>
                  <SeverityBadge severity={insight.severity} />
                </View>

                {/* Title */}
                <Text style={styles.insightTitle}>{insight.title}</Text>

                {/* Description */}
                <Text style={styles.insightDesc}>{insight.description}</Text>

                {/* Confidence bar */}
                <View style={styles.confidenceSection}>
                  <View style={styles.confidenceHeader}>
                    <Text style={styles.confidenceLabel}>Confiança</Text>
                    <Text style={[styles.confidenceValue, { color: typeInfo.color }]}>
                      {confidencePct}%
                    </Text>
                  </View>
                  <View style={styles.confidenceTrack}>
                    <View
                      style={[
                        styles.confidenceFill,
                        { width: `${confidencePct}%`, backgroundColor: typeInfo.color },
                      ]}
                    />
                  </View>
                </View>

                {/* Related sources */}
                {insight.relatedEntities.length > 0 && (
                  <View style={styles.entities}>
                    {insight.relatedEntities.map((e) => (
                      <View key={e} style={styles.entityChip}>
                        <Text style={styles.entityText}>{e}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            )
          })
        )}

        {/* Methodology note */}
        <Card padding={Spacing.base}>
          <Text style={styles.methodTitle}>Metodologia</Text>
          {[
            'Correlação de Pearson entre séries temporais',
            'Z-score (±2σ) para detecção de anomalias',
            'Regressão linear para tendências de curto prazo',
            'Janela deslizante de 7 e 30 dias',
          ].map((item) => (
            <View key={item} style={styles.methodItem}>
              <View style={styles.methodDot} />
              <Text style={styles.methodText}>{item}</Text>
            </View>
          ))}
        </Card>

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

  insightCard: { gap: Spacing.sm },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  typeIcon: { width: 36, height: 36, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  insightMeta: { flex: 1 },
  typeLabel: { fontSize: Typography.sizeXs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  timestamp: { fontSize: Typography.size2xs, color: Colors.textTertiary, marginTop: 1 },
  insightTitle: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.textPrimary },
  insightDesc: { fontSize: Typography.sizeXs, color: Colors.textSecondary, lineHeight: 18 },

  confidenceSection: { gap: 4 },
  confidenceHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  confidenceLabel: { fontSize: Typography.size2xs, color: Colors.textTertiary },
  confidenceValue: { fontSize: Typography.size2xs, fontWeight: '600' },
  confidenceTrack: { height: 4, backgroundColor: Colors.surfacePanel, borderRadius: Radius.full, overflow: 'hidden' },
  confidenceFill: { height: 4, borderRadius: Radius.full },

  entities: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  entityChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, backgroundColor: Colors.surfacePanel, borderWidth: 1, borderColor: Colors.surfaceBorder },
  entityText: { fontSize: Typography.size2xs, color: Colors.textSecondary },

  methodTitle: { fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.sm },
  methodItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  methodDot: { width: 5, height: 5, borderRadius: 999, backgroundColor: Colors.brand, marginTop: 5 },
  methodText: { flex: 1, fontSize: Typography.sizeXs, color: Colors.textSecondary, lineHeight: 16 },
})
