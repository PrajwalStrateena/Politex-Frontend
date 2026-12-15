import { cn } from '@/lib/utils'
import { tickerItems } from '../data/mock-data'
import { signed } from '@/lib/format'

/** Scrolling market-style strip of headline numbers. Pauses on hover. */
export function Ticker() {
  // Rendered twice so the -50% translate loops seamlessly
  const items = [...tickerItems, ...tickerItems]

  return (
    <div
      className="group flex items-stretch overflow-hidden rounded-xl bg-ticker text-ticker-foreground shadow-card"
      aria-label="Key indicators"
    >
      <span className="z-10 flex shrink-0 items-center gap-1.5 bg-accent px-3 font-mono text-[11px] font-bold tracking-wider text-ticker">
        <span className="size-1.5 animate-pulse rounded-full bg-ticker" aria-hidden />
        LIVE
      </span>
      <ul className="flex w-max animate-ticker gap-8 px-4 py-2.5 font-mono text-xs group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {items.map((item, i) => (
          <li
            key={`${item.label}-${i}`}
            className="flex items-center gap-2 whitespace-nowrap"
            aria-hidden={i >= tickerItems.length || undefined}
          >
            <span className="text-ticker-muted">{item.label}</span>
            <span className="font-semibold">{item.value}</span>
            <span
              className={cn(
                'tabular-nums',
                item.delta >= 0 ? 'text-ticker-up' : 'text-ticker-down',
              )}
            >
              {item.delta >= 0 ? '▲' : '▼'}{' '}
              {signed(item.delta, Number.isInteger(item.delta) ? 0 : 1)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
