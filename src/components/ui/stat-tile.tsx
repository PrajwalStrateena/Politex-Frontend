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
        'relative flex min-w-0 flex-col gap-2 overflow-hidden rounded-xl border border-border/80 bg-card p-5 shadow-card transition-shadow hover:shadow-raised',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[13px] font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-3xl font-bold tracking-tight tabular-nums">{value}</p>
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
