import {
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  CircleCheck,
  CircleMinus,
  Clock,
  Equal,
  Eye,
  EyeOff,
  TimerOff,
} from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/hooks/use-now'
import { useTranslation } from 'react-i18next'
import { StatusLabel, type StatusTone } from '@/components/ui/status-label'
import { intlLocale } from '@/i18n'
import { cn } from '@/lib/utils'
import { maskValue } from './column-utils'

/** Active / inactive status: icon + label, never colour alone. */
export function StatusChip({ active }: { active: boolean }) {
  const { t } = useTranslation('grid')
  return active ? (
    <StatusLabel icon={CircleCheck} tone="good" label={t('status.active')} />
  ) : (
    <StatusLabel
      icon={CircleMinus}
      tone="neutral"
      label={t('status.inactive')}
      className="text-muted-foreground"
    />
  )
}

export type Priority = 'low' | 'medium' | 'high' | 'critical'

const priorities: Record<Priority, { icon: typeof ChevronUp; tone: StatusTone }> = {
  low: { icon: ChevronDown, tone: 'neutral' },
  medium: { icon: Equal, tone: 'neutral' },
  high: { icon: ChevronUp, tone: 'warning' },
  critical: { icon: ChevronsUp, tone: 'critical' },
}

export function PriorityChip({ priority }: { priority: Priority }) {
  const { t } = useTranslation('grid')
  const { icon, tone } = priorities[priority]
  return <StatusLabel icon={icon} tone={tone} label={t(`priority.${priority}`)} />
}

interface DateCellProps {
  value: string | Date | null | undefined
  withTime?: boolean
}

export function DateCell({ value, withTime = false }: DateCellProps) {
  const { i18n } = useTranslation()
  if (!value) return <span className="text-muted-foreground">—</span>
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return <span className="text-muted-foreground">—</span>

  const text = new Intl.DateTimeFormat(intlLocale(i18n.language), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)

  return (
    <time dateTime={date.toISOString()} className="whitespace-nowrap tabular-nums">
      {text}
    </time>
  )
}

interface SlaCellProps {
  /** SLA length in hours (e.g. a category's resolution target) */
  hours?: number | null
  /** Deadline; when given, shows time remaining / overdue instead */
  dueAt?: string | Date | null
  now?: Date
}

export function SlaCell({ hours, dueAt, now }: SlaCellProps) {
  const { t } = useTranslation('grid')
  const current = useNow(60_000)
  const reference = now ?? current

  const duration = (h: number) => {
    const abs = Math.abs(h)
    return abs >= 48 && abs % 24 === 0
      ? t('sla.days', { count: abs / 24 })
      : t('sla.hours', { count: Math.round(abs) })
  }

  if (dueAt) {
    const remaining = (new Date(dueAt).getTime() - reference.getTime()) / 3_600_000
    if (remaining < 0) {
      return (
        <StatusLabel
          icon={TimerOff}
          tone="critical"
          label={t('sla.overdue', { time: duration(remaining) })}
        />
      )
    }
    const tone: StatusTone = hours && remaining < hours * 0.25 ? 'warning' : 'neutral'
    return (
      <StatusLabel icon={Clock} tone={tone} label={t('sla.dueIn', { time: duration(remaining) })} />
    )
  }

  if (hours === null || hours === undefined) return <span className="text-muted-foreground">—</span>
  return <span className="whitespace-nowrap tabular-nums">{duration(hours)}</span>
}

interface MaskedCellProps {
  value: string | null | undefined
  /** Accessible name of the value, e.g. "mobile number" */
  label: string
  canReveal: boolean
}

/** Sensitive value, masked by default. The reveal toggle only renders with permission. */
export function MaskedCell({ value, label, canReveal }: MaskedCellProps) {
  const { t } = useTranslation('grid')
  const [revealed, setRevealed] = useState(false)
  if (!value) return <span className="text-muted-foreground">—</span>

  const shown = revealed && canReveal
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span
        className={cn('font-mono tabular-nums', !shown && 'tracking-wider text-muted-foreground')}
      >
        {shown ? value : maskValue(value)}
      </span>
      {canReveal && (
        <button
          type="button"
          aria-pressed={shown}
          aria-label={t(shown ? 'mask.hide' : 'mask.reveal', { label })}
          onClick={(e) => {
            e.stopPropagation()
            setRevealed((r) => !r)
          }}
          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
        >
          {shown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
      )}
    </span>
  )
}
