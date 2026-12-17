import {
  ArrowRight,
  BellRing,
  CircleCheck,
  Clock,
  Inbox,
  MessageSquarePlus,
  MessageSquareText,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { usePermissions } from '@/api/authApi'
import { useDashboardSummary } from '@/api/constituencyApi'
import { number } from '@/lib/format'
import { cn } from '@/lib/utils'
import { QueryState } from './query-state'

type Tone = 'accent' | 'good' | 'critical' | 'info' | 'warning'

const TONES: Record<Tone, { chip: string; bar: string }> = {
  accent: { chip: 'bg-accent/15 text-accent-foreground', bar: 'bg-accent' },
  good: { chip: 'bg-good/12 text-good', bar: 'bg-good' },
  critical: { chip: 'bg-critical/12 text-critical', bar: 'bg-critical' },
  info: { chip: 'bg-series-1/12 text-series-1', bar: 'bg-series-1' },
  warning: { chip: 'bg-warning/20 text-foreground', bar: 'bg-warning' },
}

/** India date N days ago as YYYY-MM-DD, for the "last 7 days" link */
function istDaysAgo(days: number) {
  const d = new Date(Date.now() + 330 * 60_000 - days * 86_400_000)
  return d.toISOString().slice(0, 10)
}

interface Metric {
  label: string
  value: number
  hint: string
  icon: LucideIcon
  tone: Tone
  to?: string
}

/** Grievance summary: each number opens the matching list on the Grievances page. */
export function ComplaintTiles() {
  const query = useDashboardSummary()
  const { can } = usePermissions()
  const canRegister = can('grievances.assign')
  return (
    <section
      aria-labelledby="grievance-pulse"
      className="overflow-hidden rounded-xl border bg-card shadow-card"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <h2 id="grievance-pulse" className="text-sm font-semibold">
            Grievance pulse
          </h2>
          <p className="text-xs text-muted-foreground">
            Citizen complaints across Sangamner, updated every minute
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/grievances"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium hover:bg-muted"
          >
            All grievances <ArrowRight className="size-3.5" aria-hidden />
          </Link>
          <Link
            to="/grievances?new=1"
            hidden={!canRegister}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            <MessageSquarePlus className="size-3.5 text-accent" aria-hidden /> Register complaint
          </Link>
        </div>
      </header>
      <QueryState {...query}>
        {(s) => {
          const metrics: Metric[] = [
            {
              label: 'Open',
              value: s.openComplaints,
              hint: 'Waiting on an office',
              icon: Inbox,
              tone: 'accent',
              to: '/grievances?status=open',
            },
            {
              label: 'Past SLA',
              value: s.overdueComplaints,
              hint: 'Open beyond their due date',
              icon: Clock,
              tone: 'critical',
              to: '/grievances?status=open&overdue=1',
            },
            {
              label: 'Resolved',
              value: s.resolvedComplaints,
              hint: 'Resolved or closed',
              icon: CircleCheck,
              tone: 'good',
              to: '/grievances?status=closed',
            },
            {
              label: 'Last 7 days',
              value: s.receivedLast7Days,
              hint: 'New complaints received',
              icon: MessageSquareText,
              tone: 'info',
              to: `/grievances?status=all&from=${istDaysAgo(6)}&sort=-receivedAt`,
            },
            {
              label: 'Open alerts',
              value: s.openAlerts,
              hint: s.criticalAlerts ? `${s.criticalAlerts} critical` : 'Rising counts, overdue',
              icon: BellRing,
              tone: 'warning',
            },
          ]
          const empty = s.openComplaints + s.resolvedComplaints === 0
          return (
            <>
              <div className="grid grid-cols-2 divide-x divide-y sm:grid-cols-3 sm:divide-y-0 xl:grid-cols-5">
                {metrics.map((m) => (
                  <MetricTile key={m.label} {...m} />
                ))}
              </div>
              {empty && (
                <div className="flex flex-wrap items-center gap-3 border-t bg-muted/40 px-4 py-3 text-xs">
                  <span className="flex size-7 items-center justify-center rounded-full bg-accent/15">
                    <MessageSquarePlus className="size-3.5 text-accent-foreground" aria-hidden />
                  </span>
                  <p className="min-w-0 flex-1 text-muted-foreground">
                    <span className="font-medium text-foreground">No complaints logged yet.</span>{' '}
                    Register walk-ins, calls and WhatsApp complaints, and these numbers fill in by
                    ward.
                  </p>
                  <Link
                    to="/grievances?new=1"
                    hidden={!canRegister}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    Register the first one
                  </Link>
                </div>
              )}
            </>
          )
        }}
      </QueryState>
    </section>
  )
}

function MetricTile({ label, value, hint, icon: Icon, tone, to }: Metric) {
  const t = TONES[tone]
  const body = (
    <>
      <span
        className={cn(
          'absolute inset-x-0 top-0 h-0.5 opacity-0 transition-opacity group-hover:opacity-100',
          t.bar,
        )}
      />
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={cn('flex size-7 items-center justify-center rounded-lg', t.chip)}>
          <Icon className="size-3.5" aria-hidden />
        </span>
      </span>
      <span className="text-3xl font-semibold tracking-tight tabular-nums">
        {number.format(value)}
      </span>
      <span className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        {hint}
        {to && (
          <ArrowRight
            className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
            aria-hidden
          />
        )}
      </span>
    </>
  )
  const className = 'group relative flex min-w-0 flex-col gap-2 p-4'
  return to ? (
    <Link
      to={to}
      className={cn(
        className,
        'transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none',
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}
