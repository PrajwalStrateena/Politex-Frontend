import { RefreshCw } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { number } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useDashboardSummary } from '../hooks/use-dashboard-summary'
import { kpis, type Kpi, type Tone } from '../lib'

const TONE: Record<Tone, { number: string; icon: string; bar: string }> = {
  neutral: { number: '', icon: 'bg-muted text-muted-foreground', bar: 'bg-border' },
  critical: { number: 'text-critical', icon: 'bg-critical/12 text-critical', bar: 'bg-critical' },
  good: { number: 'text-good', icon: 'bg-good/12 text-good', bar: 'bg-good' },
  warning: { number: '', icon: 'bg-warning/20 text-foreground', bar: 'bg-warning' },
}

const GRID = 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5'

/** Open, Overdue, New today, Resolved this week, Unseen alerts: current state, not date-filtered. */
export function KpiStrip() {
  const t = useT()
  const helperId = useId()
  const query = useDashboardSummary()

  return (
    <section
      aria-label={t('kpi.label')}
      aria-describedby={helperId}
      aria-busy={query.isPending || undefined}
      className="flex flex-col gap-1.5"
    >
      <div className="overflow-hidden rounded-xl border bg-card shadow-card">
        {query.isPending ? (
          <div className={cn(GRID, 'divide-x')} aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex h-[6.5rem] flex-col gap-3 p-4">
                <span className="h-3 w-20 animate-pulse rounded bg-muted" />
                <span className="h-7 w-14 animate-pulse rounded bg-muted" />
                <span className="h-2.5 w-24 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <span className="min-w-0 flex-1">
              <span className="font-medium">{t('common.couldNotLoad')}</span>{' '}
              <span className="text-muted-foreground">{query.error.message}</span>
            </span>
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              <RefreshCw className="size-3.5" aria-hidden /> {t('common.retry')}
            </Button>
          </div>
        ) : (
          <ul className={cn(GRID, '-mb-px [&>li]:border-b [&>li:not(:last-child)]:border-r')}>
            {kpis(query.data).map((k) => (
              <li key={k.key}>
                <KpiTile kpi={k} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <p id={helperId} className="px-1 text-xs text-muted-foreground">
        {t('dashboard.currentState')}
      </p>
    </section>
  )
}

function KpiTile({ kpi }: { kpi: Kpi }) {
  const t = useT()
  const tone = TONE[kpi.tone]
  const Icon = kpi.icon
  const label = t(kpi.label)
  return (
    <Link
      to={kpi.to}
      aria-label={`${label}: ${number.format(kpi.value)}`}
      className="group relative flex h-[6.5rem] min-w-0 flex-col justify-between gap-1 p-4 transition-colors hover:bg-muted/50 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset"
    >
      <span
        className={cn(
          'absolute inset-x-0 top-0 h-0.5',
          kpi.tone === 'neutral' ? 'opacity-0 group-hover:opacity-100' : '',
          tone.bar,
        )}
      />
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-muted-foreground" title={label}>
          {label}
        </span>
        <span
          className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg', tone.icon)}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
      </span>
      <span
        className={cn('text-3xl font-semibold tracking-tight tabular-nums', tone.number)}
        // Screen readers hear about new alerts as the minute refresh brings them in
        aria-live={kpi.key === 'unseenAlerts' ? 'polite' : undefined}
      >
        {number.format(kpi.value)}
      </span>
      <span className="truncate text-[11px] text-muted-foreground" title={t(kpi.hint)}>
        {t(kpi.hint)}
      </span>
    </Link>
  )
}
