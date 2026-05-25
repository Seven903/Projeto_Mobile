import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, ScrollView, RefreshControl,
  StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Spacing, Typography, Radius } from '@/theme'
import { Card, CardHeader, KpiCard, SectionHeader, Badge, LiveIndicator, EmptyState } from '@/components/ui'
import { weatherApi, airQualityApi, alertsApi, sourcesApi } from '@/lib/api/endpoints'
import { getWeatherInfo, getAqiColor, AQI_LABELS, getSeverityColor, formatRelative } from '@/lib/utils'
import { useAppStore } from '@/stores/app.store'
import type { WeatherForecast, AirQualityReading, Alert, DataSource } from '@ifal-datahub/types'

export default function HomeScreen() {
  const { lat, lng, cityName, setLastRefreshed } = useAppStore()

  const [weather, setWeather]   = useState<WeatherForecast | null>(null)
  const [air, setAir]           = useState<AirQualityReading | null>(null)
  const [alerts, setAlerts]     = useState<Alert[]>([])
  const [sources, setSources]   = useState<DataSource[]>([])
  const [loading, setLoading]   = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError]       = useState<string | null>(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const [w, a, al, s] = await Promise.allSettled([
        weatherApi.getForecast(lat, lng),
        airQualityApi.getCurrent(lat, lng),
        alertsApi.getAll({ isActive: true, limit: 5 }),
        sourcesApi.getAll(),
      ])
      if (w.status === 'fulfilled') setWeather(w.value)
      if (a.status === 'fulfilled') setAir(a.value)
      if (al.status === 'fulfilled') setAlerts(al.value)
      if (s.status === 'fulfilled') setSources(s.value)
      setLastRefreshed()
    } catch {
      setError('Não foi possível carregar os dados. Verifique sua conexão.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [lat, lng, setLastRefreshed])

  useEffect(() => { void load() }, [load])

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.brand} />
          <Text style={styles.loadingText}>Carregando dados...</Text>
        </View>
      </SafeAreaView>
    )
  }

  const currentWeather = weather?.current
  const weatherInfo = currentWeather ? getWeatherInfo(currentWeather.weatherCode) : null
  const aqiColor = air ? getAqiColor(air.category) : Colors.textTertiary
  const onlineCount = sources.filter((s) => s.status === 'online').length
  const criticalAlerts = alerts.filter((a) => a.severity === 'critical' || a.severity === 'high')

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
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerCity}>{cityName}</Text>
            <LiveIndicator label="Dados em tempo real" />
          </View>
          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => { setRefreshing(true); void load(true) }}
          >
            <Ionicons name="refresh" size={18} color={Colors.brand} />
          </TouchableOpacity>
        </View>

        {/* Error banner */}
        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="warning-outline" size={14} color={Colors.warning} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Critical alert banner */}
        {criticalAlerts.length > 0 && (
          <TouchableOpacity
            style={styles.criticalBanner}
            onPress={() => router.push('/tabs/alerts')}
            activeOpacity={0.8}
          >
            <Ionicons name="warning" size={16} color={Colors.danger} />
            <Text style={styles.criticalText}>
              {criticalAlerts.length} alerta{criticalAlerts.length > 1 ? 's' : ''} crítico{criticalAlerts.length > 1 ? 's' : ''} ativo{criticalAlerts.length > 1 ? 's' : ''}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.danger} />
          </TouchableOpacity>
        )}

        {/* Weather hero */}
        {currentWeather && weatherInfo && (
          <Card style={styles.weatherHero} padding={Spacing.lg}>
            <View style={styles.weatherRow}>
              <View>
                <Text style={styles.weatherEmoji}>{weatherInfo.emoji}</Text>
                <Text style={styles.weatherTemp}>{currentWeather.temperature.toFixed(1)}°C</Text>
                <Text style={styles.weatherDesc}>{weatherInfo.description}</Text>
                <Text style={styles.weatherFeel}>Sensação {currentWeather.feelsLike.toFixed(1)}°C</Text>
              </View>
              <View style={styles.weatherStats}>
                {[
                  { label: 'Umidade',    value: `${currentWeather.humidity}%`,            icon: 'water-outline' },
                  { label: 'Vento',      value: `${currentWeather.windSpeed.toFixed(0)} km/h`, icon: 'flag-outline' },
                  { label: 'UV Index',   value: String(currentWeather.uvIndex),            icon: 'sunny-outline' },
                  { label: 'Precipit.', value: `${currentWeather.precipitation} mm`,      icon: 'rainy-outline' },
                ].map((item) => (
                  <View key={item.label} style={styles.weatherStat}>
                    <Ionicons name={item.icon as never} size={12} color={Colors.textTertiary} />
                    <Text style={styles.weatherStatVal}>{item.value}</Text>
                    <Text style={styles.weatherStatLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        )}

        {/* KPI Grid */}
        <View style={styles.kpiGrid}>
          <KpiCard
            label="IQA"
            value={air?.aqi ?? '—'}
            delta={air ? { text: AQI_LABELS[air.category], positive: air.aqi <= 50 } : undefined}
            icon={<Ionicons name="partly-sunny-outline" size={14} color={aqiColor} />}
            iconBg={`${aqiColor}20`}
            valueColor={aqiColor}
          />
          <View style={{ width: Spacing.sm }} />
          <KpiCard
            label="Alertas Ativos"
            value={alerts.length}
            delta={alerts.length > 0 ? { text: `${criticalAlerts.length} críticos`, positive: false } : { text: 'Nenhum crítico', positive: true }}
            icon={<Ionicons name="warning" size={14} color={Colors.danger} />}
            iconBg={Colors.dangerDim}
            valueColor={alerts.length > 0 ? Colors.danger : Colors.textPrimary}
          />
        </View>

        <View style={styles.kpiGrid}>
          <KpiCard
            label="Fontes Online"
            value={`${onlineCount}/${sources.length}`}
            icon={<Ionicons name="cloud-done" size={14} color={Colors.info} />}
            iconBg={Colors.infoDim}
            valueColor={onlineCount === sources.length ? Colors.brand : Colors.warning}
          />
          <View style={{ width: Spacing.sm }} />
          <KpiCard
            label="Pressão"
            value={currentWeather ? `${currentWeather.pressure.toFixed(0)} hPa` : '—'}
            icon={<Ionicons name="speedometer-outline" size={14} color={Colors.textSecondary} />}
            iconBg={Colors.surfacePanel}
          />
        </View>

        {/* Recent Alerts */}
        <SectionHeader
          title="Alertas Recentes"
          right={
            <TouchableOpacity onPress={() => router.push('/tabs/alerts')}>
              <Text style={styles.seeAll}>Ver todos</Text>
            </TouchableOpacity>
          }
        />

        {alerts.length === 0 ? (
          <EmptyState title="Nenhum alerta ativo" description="Todas as condições estão dentro da normalidade." />
        ) : (
          <Card padding={0}>
            {alerts.slice(0, 4).map((alert, i) => (
              <TouchableOpacity
                key={alert.id}
                style={[styles.alertItem, i < Math.min(alerts.length, 4) - 1 && styles.alertBorder]}
                onPress={() => router.push(`/alert/${alert.id}` as never)}
                activeOpacity={0.7}
              >
                <View style={[styles.alertDot, { backgroundColor: getSeverityColor(alert.severity) }]} />
                <View style={styles.alertContent}>
                  <Text style={styles.alertTitle} numberOfLines={1}>{alert.title}</Text>
                  <Text style={styles.alertMeta}>{alert.source} · {formatRelative(alert.startTime)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={Colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </Card>
        )}

        {/* 7-day forecast preview */}
        {weather?.daily && weather.daily.length > 0 && (
          <>
            <SectionHeader title="Previsão 7 dias" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.forecastRow}>
                {weather.daily.slice(0, 7).map((day) => {
                  const info = getWeatherInfo(day.weatherCode)
                  const date = new Date(day.date)
                  const dayLabel = date.toLocaleDateString('pt-BR', { weekday: 'short' })
                  return (
                    <Card key={day.date} style={styles.forecastCard} padding={Spacing.sm}>
                      <Text style={styles.forecastDay}>{dayLabel}</Text>
                      <Text style={styles.forecastEmoji}>{info.emoji}</Text>
                      <Text style={styles.forecastMax}>{day.temperatureMax.toFixed(0)}°</Text>
                      <Text style={styles.forecastMin}>{day.temperatureMin.toFixed(0)}°</Text>
                      {day.precipitationSum > 0 && (
                        <Text style={styles.forecastRain}>{day.precipitationSum.toFixed(0)}mm</Text>
                      )}
                    </Card>
                  )
                })}
              </View>
            </ScrollView>
          </>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  loadingText: { fontSize: Typography.sizeSm, color: Colors.textSecondary },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xs },
  headerCity: { fontSize: Typography.sizeXl, fontWeight: '700', color: Colors.textPrimary },
  refreshBtn: { width: 36, height: 36, borderRadius: Radius.lg, backgroundColor: Colors.brandDim, alignItems: 'center', justifyContent: 'center' },

  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.warningDim, borderRadius: Radius.lg, padding: Spacing.sm },
  errorText: { flex: 1, fontSize: Typography.sizeXs, color: Colors.warning },

  criticalBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.dangerDim, borderRadius: Radius.lg, padding: Spacing.sm,
    borderWidth: 1, borderColor: `${Colors.danger}30`,
  },
  criticalText: { flex: 1, fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.danger },

  weatherHero: { marginBottom: Spacing.xs },
  weatherRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  weatherEmoji: { fontSize: 40, marginBottom: 4 },
  weatherTemp: { fontSize: Typography.size5xl, fontWeight: '700', color: Colors.textPrimary },
  weatherDesc: { fontSize: Typography.sizeMd, color: Colors.textSecondary, marginTop: 2 },
  weatherFeel: { fontSize: Typography.sizeXs, color: Colors.textTertiary, marginTop: 2 },
  weatherStats: { gap: Spacing.sm, alignItems: 'flex-end' },
  weatherStat: { alignItems: 'flex-end', gap: 1 },
  weatherStatVal: { fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.textPrimary },
  weatherStatLabel: { fontSize: Typography.size2xs, color: Colors.textTertiary },

  kpiGrid: { flexDirection: 'row' },

  seeAll: { fontSize: Typography.sizeSm, color: Colors.brand, fontWeight: '500' },

  alertItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  alertBorder: { borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  alertDot: { width: 8, height: 8, borderRadius: 999 },
  alertContent: { flex: 1 },
  alertTitle: { fontSize: Typography.sizeSm, fontWeight: '500', color: Colors.textPrimary },
  alertMeta: { fontSize: Typography.size2xs, color: Colors.textTertiary, marginTop: 2 },

  forecastRow: { flexDirection: 'row', gap: Spacing.sm, paddingBottom: Spacing.xs },
  forecastCard: { width: 70, alignItems: 'center', gap: 2 },
  forecastDay: { fontSize: Typography.size2xs, color: Colors.textSecondary, textTransform: 'capitalize' },
  forecastEmoji: { fontSize: 22, marginVertical: 2 },
  forecastMax: { fontSize: Typography.sizeSm, fontWeight: '600', color: Colors.danger },
  forecastMin: { fontSize: Typography.sizeSm, color: Colors.info },
  forecastRain: { fontSize: Typography.size2xs, color: Colors.info },
})
