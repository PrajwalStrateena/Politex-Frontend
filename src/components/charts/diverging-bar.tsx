import { cn } from '@/lib/utils'

interface DivergingBarProps {
  value: number
  /** Absolute value that fills one half of the bar */
  max: number
}

/** Bar centred on zero: green to the right for positive, red to the left for negative. */
export function DivergingBar({ value, max }: DivergingBarProps) {
  const pct = (Math.abs(value) / (max || 1)) * 50
  return (
    <div className="relative h-2.5 w-full min-w-20" aria-hidden>
      <div className="absolute inset-y-0 left-1/2 w-px bg-axis" />
      <div
        className={cn(
          'absolute inset-y-0',
          value >= 0 ? 'left-1/2 rounded-r bg-diverge-pos' : 'right-1/2 rounded-l bg-diverge-neg',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
