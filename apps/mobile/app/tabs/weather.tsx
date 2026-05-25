import React, { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator, Dimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LineChart } from 'react-native-chart-kit'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, SectionHeader, Divider } from '@/components/ui'
import { weatherApi } from '@/lib/api/endpoints'
import { getWeatherInfo, formatDate } from '@/lib/utils'
import type { WeatherForecast } from '@ifal-datahub/types'
import { useAppStore } from '@/stores/app.store'

const CHART_WIDTH = Dimensions.get('window').width - Spacing.base * 2

export default function WeatherScreen() {
  const { lat, lng } = useAppStore()
  const [data, setData]     = useState<WeatherForecast | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    weatherApi.getForecast(lat, lng)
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
          <Text style={styles.errorText}>Dados de clima indisponíveis.</Text>
        </View>
      </SafeAreaView>
    )
  }

  // Last 12 hourly readings
  const hourly12 = data.hourly.slice(-12)
  const chartLabels = hourly12
    .filter((_, i) => i % 3 === 0)
    .map((h) => formatDate(h.time, 'HH\'h\''))
  const chartTemps  = hourly12.map((h) => h.temperature)
  const chartHumidity = hourly12.map((h) => h.humidity)

  const current = data.current

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionHeader title="Clima" subtitle={`Open-Meteo · Maceió, AL`} />

        {/* Current conditions */}
        <Card padding={Spacing.base}>
          <CardHeader title="Condições Atuais" />
          <View style={styles.condGrid}>
            {[
              { label: 'Temperatura',  value: `${current.temperature.toFixed(1)}°C` },
              { label: 'Sensação',     value: `${current.feelsLike.toFixed(1)}°C` },
              { label: 'Umidade',      value: `${current.humidity}%` },
              { label: 'Vento',        value: `${current.windSpeed.toFixed(0)} km/h` },
              { label: 'Pressão',      value: `${current.pressure.toFixed(0)} hPa` },
              { label: 'Visibilidade', value: `${current.visibility.toFixed(0)} km` },
              { label: 'UV Index',     value: String(current.uvIndex) },
              { label: 'Nebulosidade', value: `${current.cloudCover}%` },
            ].map((item) => (
              <View key={item.label} style={styles.condItem}>
                <Text style={styles.condLabel}>{item.label}</Text>
                <Text style={styles.condValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Temperature chart */}
        <Card padding={Spacing.sm}>
          <Text style={styles.chartTitle}>Temperatura — Últimas 12h</Text>
          <LineChart
            data={{
              labels: chartLabels,
              datasets: [
                { data: chartTemps, color: () => Colors.warning, strokeWidth: 2 },
                { data: chartHumidity.map((h) => h / 5), color: () => Colors.info, strokeWidth: 1.5 },
              ],
              legend: ['Temp (°C)', 'Umidade /5'],
            }}
            width={CHART_WIDTH}
            height={180}
            chartConfig={chartConfig}
            bezier
            style={styles.chart}
            withDots={false}
            withShadow={false}
          />
        </Card>

        {/* 7-day forecast */}
        <SectionHeader title="Previsão — 7 dias" />
        <Card padding={0}>
          {data.daily.map((day, i) => {
            const info = getWeatherInfo(day.weatherCode)
            return (
              <View key={day.date}>
                <View style={styles.forecastRow}>
                  <Text style={styles.forecastDay}>
                    {new Date(day.date).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                  </Text>
                  <Text style={styles.forecastEmoji}>{info.emoji}</Text>
                  <Text style={styles.forecastDesc} numberOfLines={1}>{info.description}</Text>
                  <View style={styles.forecastTemps}>
                    <Text style={styles.tempMax}>{day.temperatureMax.toFixed(0)}°</Text>
                    <Text style={styles.tempMin}>{day.temperatureMin.toFixed(0)}°</Text>
                  </View>
                  {day.precipitationSum > 0 && (
                    <Text style={styles.rain}>{day.precipitationSum.toFixed(0)}mm</Text>
                  )}
                </View>
                {i < data.daily.length - 1 && <Divider />}
              </View>
            )
          })}
        </Card>

        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function CardHeader({ title }: { title: string }) {
  return <Text style={styles.cardTitle}>{title}</Text>
}

const chartConfig = {
  backgroundColor: Colors.surfaceCard,
  backgroundGradientFrom: Colors.surfaceCard,
  backgroundGradientTo: Colors.surfaceCard,
  decimalPlaces: 1,
  color: (opacity = 1) => `rgba(255,184,77,${opacity})`,
  labelColor: () => Colors.textTertiary,
  style: { borderRadius: Radius.lg },
  propsForDots: { r: '0' },
  propsForBackgroundLines: { stroke: Colors.surfaceBorder, strokeWidth: 1 },
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surfaceBase },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: Colors.textSecondary, fontSize: Typography.sizeMd },
  cardTitle: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.sm },
  condGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  condItem: { width: '47%', backgroundColor: Colors.surfacePanel, borderRadius: Radius.md, padding: Spacing.sm },
  condLabel: { fontSize: Typography.size2xs, color: Colors.textTertiary, marginBottom: 2 },
  condValue: { fontSize: Typography.sizeMd, fontWeight: '600', color: Colors.textPrimary },
  chartTitle: { fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.xs, paddingHorizontal: Spacing.sm, paddingTop: Spacing.sm },
  chart: { borderRadius: Radius.lg, marginLeft: -Spacing.sm },
  forecastRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.sm },
  forecastDay: { width: 95, fontSize: Typography.sizeXs, color: Colors.textSecondary },
  forecastEmoji: { fontSize: 18, width: 28 },
  forecastDesc: { flex: 1, fontSize: Typography.sizeXs, color: Colors.textSecondary },
  forecastTemps: { flexDirection: 'row', gap: 6 },
  tempMax: { fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.danger },
  tempMin: { fontSize: Typography.sizeSm, color: Colors.info },
  rain: { fontSize: Typography.size2xs, color: Colors.info, width: 36, textAlign: 'right' },
})
