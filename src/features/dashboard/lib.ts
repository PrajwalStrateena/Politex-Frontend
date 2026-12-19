import {
  AlertOctagon,
  BellRing,
  CircleCheck,
  Clock,
  Inbox,
  Info,
  MessageSquarePlus,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import type { AlertSeverity } from '@/api/alertsApi'
import type { DashboardSummary, NeedsActionItem } from '@/api/dashboardApi'
import type { StatusTone } from '@/components/ui/status-label'
import type { MessageKey } from '@/lib/i18n'
import { withWard } from './hooks/use-ward-filter'
import { NEEDS_ACTION_ROWS } from './hooks/use-needs-action'

// Rules shared by the dashboard blocks (kept apart from the components so fast refresh works)

export type Tone = 'neutral' | 'critical' | 'good' | 'warning'

export interface Kpi {
  key: 'open' | 'overdue' | 'newToday' | 'resolvedWeek' | 'unseenAlerts'
  label: MessageKey
  hint: MessageKey
  value: number
  to: string
  icon: LucideIcon
  /** Colour only when the number calls for attention; the label always says what it is */
  tone: Tone
}

/**
 * Where each number leads. The server counts with the same rules and area limit as these lists,
 * so the number on a tile equals the rows it opens.
 */
export function kpis(s: DashboardSummary): Kpi[] {
  const ward = s.ward ?? undefined
  return [
    {
      key: 'open',
      label: 'kpi.open',
      hint: 'kpi.openHint',
      value: s.openComplaints,
      to: withWard('/grievances?status=open', ward),
      icon: Inbox,
      tone: 'neutral',
    },
    {
      key: 'overdue',
      label: 'kpi.overdue',
      hint: 'kpi.overdueHint',
      value: s.overdueComplaints,
      to: withWard('/grievances?status=open&overdue=1', ward),
      icon: Clock,
      tone: s.overdueComplaints > 0 ? 'critical' : 'neutral',
    },
    {
      key: 'newToday',
      label: 'kpi.newToday',
      hint: 'kpi.newTodayHint',
      value: s.newToday,
      to: withWard(`/grievances?status=all&from=${s.today}&to=${s.today}&sort=-receivedAt`, ward),
      icon: MessageSquarePlus,
      tone: 'neutral',
    },
    {
      key: 'resolvedWeek',
      label: 'kpi.resolvedWeek',
      hint: 'kpi.resolvedWeekHint',
      value: s.resolvedThisWeek,
      to: withWard(
        `/grievances?status=all&resolvedFrom=${s.weekStart}&resolvedTo=${s.today}&sort=-updatedAt`,
        ward,
      ),
      icon: CircleCheck,
      tone: s.resolvedThisWeek > 0 ? 'good' : 'neutral',
    },
    {
      key: 'unseenAlerts',
      label: 'kpi.unseenAlerts',
      hint: 'kpi.unseenAlertsHint',
      value: s.unseenAlerts,
      to: withWard('/alerts?status=unseen', ward),
      icon: BellRing,
      tone: s.unseenAlerts > 0 ? 'warning' : 'neutral',
    },
  ]
}

/** Overdue first, then the earliest due date, at most 5 rows (the server sorts the same way). */
export function topRows(items: NeedsActionItem[]) {
  return [...items]
    .sort(
      (a, b) =>
        Number(b.isOverdue) - Number(a.isOverdue) ||
        (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'),
    )
    .slice(0, NEEDS_ACTION_ROWS)
}

/** "2 d", "3 h", "40 min" */
export interface Units {
  min: string
  h: string
  d: string
}

const EN_UNITS: Units = { min: 'min', h: 'h', d: 'd' }

export function duration(ms: number, units: Units = EN_UNITS) {
  const minutes = Math.round(Math.abs(ms) / 60_000)
  if (minutes < 60) return `${Math.max(minutes, 1)} ${units.min}`
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} ${units.h}`
  return `${Math.round(minutes / 1440)} ${units.d}`
}

export const SEVERITY: Record<AlertSeverity, { icon: LucideIcon; tone: StatusTone }> = {
  critical: { icon: AlertOctagon, tone: 'critical' },
  warning: { icon: TriangleAlert, tone: 'warning' },
  info: { icon: Info, tone: 'neutral' },
}

/** Below this many complaints in the previous period, a percentage misleads: show the plain difference */
export const PERCENT_MIN_BASE = 5

export interface WardChange {
  direction: 'up' | 'down' | 'same'
  /** "3" or "40%" */
  value: string
}

/** Received now vs the period just before: "+3" when the base is small, "+40%" otherwise */
export function wardChange(received: number, previous: number): WardChange {
  const diff = received - previous
  if (diff === 0) return { direction: 'same', value: '0' }
  const direction = diff > 0 ? 'up' : 'down'
  if (previous < PERCENT_MIN_BASE) return { direction, value: String(Math.abs(diff)) }
  return { direction, value: `${Math.round((Math.abs(diff) / previous) * 100)}%` }
}

/** A Grievances list link from its URL keys (empty values left out) */
export function grievancesLink(params: Record<string, string | undefined>) {
  const query = new URLSearchParams(
    Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])),
  )
  return `/grievances?${query}`
}
