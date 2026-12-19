import { Link } from 'react-router'
import type { Breakdown, BreakdownBy } from '@/api/dashboardApi'
import { number } from '@/lib/format'
import { useLanguage, useT } from '@/lib/i18n'
import { BREAKDOWN_ROWS, useBreakdown } from '../hooks/use-breakdown'
import { useDateRange } from '../hooks/use-date-range'
import { grievancesLink } from '../lib'
import { Block, SkeletonRows } from './block'

/**
 * Complaints received in the period by category or government office: the top 5 as bars, then "Other".
 * Each bar opens the Grievances list with the same filter and dates, so its number equals the rows.
 */
export function BreakdownBarsCard({ by, className }: { by: BreakdownBy; className?: string }) {
  const t = useT()
  const { range } = useDateRange()
  const query = useBreakdown(by, range)

  return (
    <Block
      title={t(by === 'category' ? 'breakdown.category' : 'breakdown.department')}
      helper={t('breakdown.helper')}
      query={query}
      className={className}
      skeleton={<SkeletonRows rows={BREAKDOWN_ROWS + 1} height="h-9" />}
    >
      {query.data && <Bars data={query.data} />}
    </Block>
  )
}

function Bars({ data }: { data: Breakdown }) {
  const t = useT()
  const { language } = useLanguage()
  if (data.total === 0)
    return (
      <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t('breakdown.empty')}</p>
    )

  const max = Math.max(...data.items.map((i) => i.received), data.other.received, 1)
  return (
    <ul className="flex flex-col gap-1 p-2">
      {data.items.map((item) => {
        const name = (language === 'mr' && item.nameMr) || item.name
        return (
          <li key={item.code}>
            <Link
              to={grievancesLink({
                status: 'all',
                [data.by]: item.code,
                ward: data.ward ?? undefined,
                from: data.from,
                to: data.to,
                sort: '-receivedAt',
              })}
              aria-label={t('breakdown.aria', { name, count: number.format(item.received) })}
              className="group grid h-9 grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 rounded-md px-2 text-xs hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none sm:grid-cols-[minmax(0,12rem)_1fr_auto]"
            >
              <span className="truncate" title={name}>
                {name}
              </span>
              <Bar value={item.received} max={max} />
              <span className="w-10 text-right font-semibold tabular-nums">
                {number.format(item.received)}
              </span>
            </Link>
          </li>
        )
      })}
      {data.other.received > 0 && (
        <li className="grid h-9 grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 px-2 text-xs text-muted-foreground sm:grid-cols-[minmax(0,12rem)_1fr_auto]">
          <span className="truncate">{t('breakdown.other', { groups: data.other.groups })}</span>
          <Bar value={data.other.received} max={max} muted />
          <span className="w-10 text-right font-semibold tabular-nums">
            {number.format(data.other.received)}
          </span>
        </li>
      )}
    </ul>
  )
}

function Bar({ value, max, muted = false }: { value: number; max: number; muted?: boolean }) {
  return (
    <span className="h-3 overflow-hidden rounded-r bg-muted/60" aria-hidden>
      <span
        className={
          muted
            ? 'block h-full rounded-r bg-muted-foreground/40'
            : 'block h-full rounded-r bg-accent group-hover:opacity-90'
        }
        style={{ width: `${Math.max((value / max) * 100, 2)}%` }}
      />
    </span>
  )
}
