import React, { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, SectionHeader } from '@/components/ui'
import { airQualityApi } from '@/lib/api/endpoints'
import { getAqiColor, AQI_LABELS } from '@/lib/utils'
import { useAppStore } from '@/stores/app.store'
import type { AirQualityReading } from '@ifal-datahub/types'

export default function AirQualityScreen() {
  const { lat, lng } = useAppStore()
  const [data, setData] = useState<AirQualityReading | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    airQualityApi.getCurrent(lat, lng)
      .then(setData)
      .catch(() => null)
      .finally(() => setLoading(false))
  }, [lat, lng])

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.brand} />
        </View>
      </SafeAreaView>
    )
  }

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Dados de qualidade do ar indisponíveis.</Text>
        </View>
      </SafeAreaView>
    )
  }

  const aqiColor = getAqiColor(data.category)

  const pollutants = [
    { label: 'PM2.5', value: `${data.pm25.toFixed(1)} µg/m³`, color: Colors.warning },
    { label: 'PM10',  value: `${data.pm10.toFixed(1)} µg/m³`, color: Colors.info },
    { label: 'O₃',    value: `${data.o3.toFixed(1)} µg/m³`,   color: '#8884d8' },
    { label: 'NO₂',   value: `${data.no2.toFixed(1)} µg/m³`,  color: '#82ca9d' },
    { label: 'SO₂',   value: `${data.so2.toFixed(1)} µg/m³`,  color: '#ffc658' },
    { label: 'CO',    value: `${data.co.toFixed(1)} µg/m³`,   color: '#a4de6c' },
  ]

  const aqiScale = [
    { label: 'Boa',             range: '0–50',      color: '#00e400' },
    { label: 'Moderada',        range: '51–100',    color: '#ffff00' },
    { label: 'Ruim (sensíveis)', range: '101–150',  color: '#ff7e00' },
    { label: 'Ruim',            range: '151–200',   color: '#ff0000' },
    { label: 'Muito Ruim',      range: '201–300',   color: '#8f3f97' },
    { label: 'Perigosa',        range: '301–500',   color: '#7e0023' },
  ]

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionHeader title="Qualidade do Ar" subtitle={`OpenAQ · ${data.stationName}`} />

        {/* AQI Hero */}
        <Card padding={Spacing.lg} style={[styles.aqiCard, { borderLeftColor: aqiColor }]}>
          <Text style={styles.aqiLabel}>Índice de Qualidade do Ar (IQA)</Text>
          <View style={styles.aqiRow}>
            <Text style={[styles.aqiValue, { color: aqiColor }]}>{data.aqi}</Text>
            <View style={styles.aqiInfo}>
              <Text style={[styles.aqiCategory, { color: aqiColor }]}>{AQI_LABELS[data.category]}</Text>
              <Text style={styles.aqiStation}>{data.stationName}</Text>
            </View>
          </View>
          <View style={[styles.aqiBar, { backgroundColor: `${aqiColor}30` }]}>
            <View style={[styles.aqiBarFill, { width: `${Math.min(data.aqi / 5, 100)}%`, backgroundColor: aqiColor }]} />
          </View>
        </Card>

        {/* Pollutants */}
        <Card padding={Spacing.base}>
          <CardSectionTitle title="Poluentes" />
          <View style={styles.pollGrid}>
            {pollutants.map((p) => (
              <View key={p.label} style={styles.pollItem}>
                <View style={[styles.pollDot, { backgroundColor: p.color }]} />
                <Text style={styles.pollLabel}>{p.label}</Text>
                <Text style={styles.pollValue}>{p.value}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* AQI Scale */}
        <SectionHeader title="Escala IQA" />
        <Card padding={Spacing.base}>
          {aqiScale.map((level, i) => {
            const isCurrent = data.category === level.label.toLowerCase().replace(/[()]/g, '').slice(0, 20) as never
            return (
              <View
                key={level.label}
                style={[styles.scaleRow, isCurrent && { backgroundColor: `${level.color}20`, borderRadius: Radius.md }]}
              >
                <View style={[styles.scaleDot, { backgroundColor: level.color }]} />
                <Text style={[styles.scaleLabel, isCurrent && { fontWeight: '700' }]}>{level.label}</Text>
                <Text style={[styles.scaleRange, isCurrent && { fontWeight: '600' }]}>{level.range}</Text>
                {isCurrent && (
                  <View style={[styles.scaleBadge, { backgroundColor: level.color }]}>
                    <Text style={styles.scaleBadgeText}>Atual</Text>
                  </View>
                )}
              </View>
            )
          })}
        </Card>

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function CardSectionTitle({ title }: { title: string }) {
  return <Text style={styles.cardSectionTitle}>{title}</Text>
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surfaceBase },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: Colors.textSecondary, fontSize: Typography.sizeMd },

  aqiCard: { borderLeftWidth: 4 },
  aqiLabel: { fontSize: Typography.sizeXs, color: Colors.textTertiary, marginBottom: Spacing.sm },
  aqiRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.md },
  aqiValue: { fontSize: Typography.size5xl, fontWeight: '700' },
  aqiInfo: { paddingBottom: 4 },
  aqiCategory: { fontSize: Typography.sizeMd, fontWeight: '600' },
  aqiStation: { fontSize: Typography.size2xs, color: Colors.textTertiary, marginTop: 2 },
  aqiBar: { height: 6, borderRadius: 3, marginTop: Spacing.md },
  aqiBarFill: { height: 6, borderRadius: 3 },

  cardSectionTitle: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.sm },

  pollGrid: { gap: Spacing.sm },
  pollItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  pollDot: { width: 8, height: 8, borderRadius: 4 },
  pollLabel: { width: 50, fontSize: Typography.sizeSm, fontWeight: '500', color: Colors.textPrimary },
  pollValue: { flex: 1, fontSize: Typography.sizeSm, color: Colors.textSecondary, textAlign: 'right' },

  scaleRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.xs,
  },
  scaleDot: { width: 10, height: 10, borderRadius: 5 },
  scaleLabel: { flex: 1, fontSize: Typography.sizeSm, color: Colors.textPrimary },
  scaleRange: { fontSize: Typography.sizeXs, color: Colors.textSecondary },
  scaleBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.sm },
  scaleBadgeText: { fontSize: Typography.size2xs, fontWeight: '600', color: '#000' },
})
