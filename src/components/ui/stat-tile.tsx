import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react'
import { Sparkline } from '@/components/charts/sparkline'
import { formatDelta } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface StatTileProps {
  label: string
  value: string
  delta?: number
  /** Comparison period, e.g. "vs last week" */
  deltaLabel?: string
  /** Whether an increase is good news (colors the delta) */
  upIsGood?: boolean
  unit?: string
  trend?: number[]
  icon?: LucideIcon
  className?: string
}

/** Headline number with an optional signed delta and sparkline. */
export function StatTile({
  label,
  value,
  delta,
  deltaLabel,
  upIsGood = true,
  unit,
  trend,
  icon: Icon,
  className,
}: StatTileProps) {
  const good = !delta ? null : delta > 0 === upIsGood
  const DeltaIcon = !delta ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-1.5 rounded-xl border bg-card p-4 shadow-card',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-foreground">
            <Icon className="size-3.5" aria-hidden />
          </span>
        )}
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
        {trend && <Sparkline values={trend} />}
      </div>
      {delta !== undefined && (
        <p className="flex items-center gap-1 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-medium tabular-nums',
              good === true && 'text-up',
              good === false && 'text-down',
              good === null && 'text-muted-foreground',
            )}
          >
            <DeltaIcon className="size-3.5" aria-hidden />
            {formatDelta(delta, unit)}
          </span>
          {deltaLabel && <span className="text-muted-foreground">{deltaLabel}</span>}
        </p>
      )}
    </div>
  )
}
