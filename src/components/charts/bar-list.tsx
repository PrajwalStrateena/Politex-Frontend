import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface BarListItem {
  label: string
  value: number
  /** Extra context shown in the hover tooltip */
  detail?: ReactNode
}

interface BarListProps {
  items: BarListItem[]
  formatValue?: (value: number) => string
}

/** Single-series horizontal bars with the value at the tip and a hover tooltip. */
export function BarList({ items, formatValue = (v) => `${v}%` }: BarListProps) {
  const [hover, setHover] = useState<string | null>(null)
  const max = Math.max(...items.map((i) => i.value))

  return (
    <ul className="flex flex-col gap-2.5 p-3">
      {items.map((item) => (
        <li
          key={item.label}
          className="relative grid grid-cols-[7.5rem_1fr] items-center gap-3 text-xs"
          onPointerEnter={() => setHover(item.label)}
          onPointerLeave={() => setHover(null)}
        >
          <span className="truncate text-muted-foreground">{item.label}</span>
          <span className="flex items-center gap-2">
            <span
              className={cn(
                'h-3 rounded-r bg-accent transition-opacity',
                hover && hover !== item.label && 'opacity-40',
              )}
              style={{ width: `${(item.value / (max || 1)) * 80}%` }}
            />
            <span className="font-semibold tabular-nums">{formatValue(item.value)}</span>
          </span>
          {hover === item.label && (
            <span className="pointer-events-none absolute -top-7 right-0 z-10 rounded-md border bg-card px-2 py-1 whitespace-nowrap shadow-lg">
              {item.label}: <b className="tabular-nums">{formatValue(item.value)}</b>
              {item.detail && <span className="text-muted-foreground"> {item.detail}</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
