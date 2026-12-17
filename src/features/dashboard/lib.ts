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
  return [
    {
      key: 'open',
      label: 'kpi.open',
      hint: 'kpi.openHint',
      value: s.openComplaints,
      to: '/grievances?status=open',
      icon: Inbox,
      tone: 'neutral',
    },
    {
      key: 'overdue',
      label: 'kpi.overdue',
      hint: 'kpi.overdueHint',
      value: s.overdueComplaints,
      to: '/grievances?status=open&overdue=1',
      icon: Clock,
      tone: s.overdueComplaints > 0 ? 'critical' : 'neutral',
    },
    {
      key: 'newToday',
      label: 'kpi.newToday',
      hint: 'kpi.newTodayHint',
      value: s.newToday,
      to: `/grievances?status=all&from=${s.today}&to=${s.today}&sort=-receivedAt`,
      icon: MessageSquarePlus,
      tone: 'neutral',
    },
    {
      key: 'resolvedWeek',
      label: 'kpi.resolvedWeek',
      hint: 'kpi.resolvedWeekHint',
      value: s.resolvedThisWeek,
      to: `/grievances?status=all&resolvedFrom=${s.weekStart}&resolvedTo=${s.today}&sort=-updatedAt`,
      icon: CircleCheck,
      tone: s.resolvedThisWeek > 0 ? 'good' : 'neutral',
    },
    {
      key: 'unseenAlerts',
      label: 'kpi.unseenAlerts',
      hint: 'kpi.unseenAlertsHint',
      value: s.unseenAlerts,
      to: '/alerts?status=unseen',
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
export function duration(ms: number) {
  const minutes = Math.round(Math.abs(ms) / 60_000)
  if (minutes < 60) return `${Math.max(minutes, 1)} min`
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h`
  return `${Math.round(minutes / 1440)} d`
}

export const SEVERITY: Record<AlertSeverity, { icon: LucideIcon; tone: StatusTone }> = {
  critical: { icon: AlertOctagon, tone: 'critical' },
  warning: { icon: TriangleAlert, tone: 'warning' },
  info: { icon: Info, tone: 'neutral' },
}
