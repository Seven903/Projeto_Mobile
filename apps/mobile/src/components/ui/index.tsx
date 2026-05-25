import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  type StyleProp,
} from 'react-native'
import { Colors, Spacing, Radius, Typography, Shadows } from '@/theme'
import type { Severity } from '@ifal-datahub/types'
import { getSeverityColor, getSeverityBg, SEVERITY_LABELS } from '@/lib/utils'

// ─── Card ──────────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  padding?: number
}

export function Card({ children, style, padding = Spacing.base }: CardProps) {
  return (
    <View style={[styles.card, { padding }, style]}>
      {children}
    </View>
  )
}

// ─── Card Header ───────────────────────────────────────────

interface CardHeaderProps {
  title: string
  subtitle?: string
  right?: React.ReactNode
}

export function CardHeader({ title, subtitle, right }: CardHeaderProps) {
  return (
    <View style={styles.cardHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        {subtitle && <Text style={styles.cardSubtitle}>{subtitle}</Text>}
      </View>
      {right && <View>{right}</View>}
    </View>
  )
}

// ─── Badge ─────────────────────────────────────────────────

type BadgeVariant = 'brand' | 'danger' | 'warning' | 'info' | 'default'

interface BadgeProps {
  children: string
  variant?: BadgeVariant
  dot?: boolean
  small?: boolean
}

const BADGE_COLORS: Record<BadgeVariant, { bg: string; text: string; dot?: string }> = {
  brand:   { bg: Colors.brandDim,   text: Colors.brand,          dot: Colors.brand },
  danger:  { bg: Colors.dangerDim,  text: Colors.danger,         dot: Colors.danger },
  warning: { bg: Colors.warningDim, text: Colors.warning,        dot: Colors.warning },
  info:    { bg: Colors.infoDim,    text: Colors.info,           dot: Colors.info },
  default: { bg: Colors.surfacePanel, text: Colors.textSecondary },
}

export function Badge({ children, variant = 'default', dot, small }: BadgeProps) {
  const cfg = BADGE_COLORS[variant]
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }, small && styles.badgeSmall]}>
      {dot && cfg.dot && (
        <View style={[styles.badgeDot, { backgroundColor: cfg.dot }]} />
      )}
      <Text style={[styles.badgeText, { color: cfg.text }, small && styles.badgeTextSmall]}>
        {children}
      </Text>
    </View>
  )
}

// ─── Severity Badge ────────────────────────────────────────

export function SeverityBadge({ severity }: { severity: Severity }) {
  const variantMap: Record<Severity, BadgeVariant> = {
    critical: 'danger',
    high: 'danger',
    medium: 'warning',
    low: 'info',
    info: 'default',
  }
  return <Badge variant={variantMap[severity]} dot>{SEVERITY_LABELS[severity]}</Badge>
}

// ─── KPI Card ──────────────────────────────────────────────

interface KpiCardProps {
  label: string
  value: string | number
  delta?: { text: string; positive?: boolean }
  icon?: React.ReactNode
  iconBg?: string
  valueColor?: string
  style?: StyleProp<ViewStyle>
}

export function KpiCard({ label, value, delta, icon, iconBg, valueColor, style }: KpiCardProps) {
  return (
    <Card style={[styles.kpiCard, style]}>
      <View style={styles.kpiTop}>
        <Text style={styles.kpiLabel}>{label}</Text>
        {icon && (
          <View style={[styles.kpiIcon, { backgroundColor: iconBg ?? Colors.surfacePanel }]}>
            {icon}
          </View>
        )}
      </View>
      <Text style={[styles.kpiValue, valueColor ? { color: valueColor } : undefined]}>
        {value}
      </Text>
      {delta && (
        <Text style={[styles.kpiDelta, { color: delta.positive ? Colors.brand : Colors.danger }]}>
          {delta.text}
        </Text>
      )}
    </Card>
  )
}

// ─── Section Header ────────────────────────────────────────

interface SectionHeaderProps {
  title: string
  subtitle?: string
  right?: React.ReactNode
}

export function SectionHeader({ title, subtitle, right }: SectionHeaderProps) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  )
}

// ─── Divider ───────────────────────────────────────────────

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />
}

// ─── Live Indicator ────────────────────────────────────────

export function LiveIndicator({ label = 'Ao vivo' }: { label?: string }) {
  return (
    <View style={styles.liveRow}>
      <View style={styles.liveDot} />
      <Text style={styles.liveText}>{label}</Text>
    </View>
  )
}

// ─── Empty State ───────────────────────────────────────────

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description && <Text style={styles.emptyDesc}>{description}</Text>}
    </View>
  )
}

// ─── Styles ────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  cardTitle: {
    fontSize: Typography.sizeMd,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: Typography.sizeXs,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    gap: 4,
    alignSelf: 'flex-start',
  },
  badgeSmall: { paddingHorizontal: 6, paddingVertical: 2 },
  badgeDot: { width: 5, height: 5, borderRadius: 999 },
  badgeText: { fontSize: Typography.size2xs, fontWeight: '600' },
  badgeTextSmall: { fontSize: 9 },

  kpiCard: { flex: 1 },
  kpiTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  kpiLabel: { fontSize: Typography.size2xs, fontWeight: '600', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  kpiIcon: { width: 28, height: 28, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: Typography.size3xl, fontWeight: '700', color: Colors.textPrimary },
  kpiDelta: { fontSize: Typography.sizeXs, marginTop: 4 },

  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: Spacing.sm },
  sectionTitle: { fontSize: Typography.sizeXl, fontWeight: '700', color: Colors.textPrimary },
  sectionSubtitle: { fontSize: Typography.sizeXs, color: Colors.textSecondary, marginTop: 2 },

  divider: { height: 1, backgroundColor: Colors.surfaceBorder },

  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 6, height: 6, borderRadius: 999, backgroundColor: Colors.brand },
  liveText: { fontSize: Typography.sizeXs, color: Colors.brand, fontWeight: '500' },

  emptyState: { alignItems: 'center', paddingVertical: Spacing['3xl'] },
  emptyTitle: { fontSize: Typography.sizeMd, color: Colors.textSecondary, fontWeight: '500' },
  emptyDesc: { fontSize: Typography.sizeXs, color: Colors.textTertiary, marginTop: 4, textAlign: 'center' },
})
