import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import type { WardAttention } from '@/api/dashboardApi'
import { number } from '@/lib/format'
import { useLanguage, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useDateRange } from '../hooks/use-date-range'
import { useWardAttention, WARD_ROWS } from '../hooks/use-ward-attention'
import { grievancesLink, wardChange } from '../lib'
import { Block, SkeletonRows } from './block'

/**
 * Wards (villages, prabhags, the council) with the most open complaints, their overdue count, and complaints
 * received in the period vs the period of the same length before it. Field staff get "My villages".
 * A row opens the ward's open complaints.
 */
export function WardAttentionTable({ className }: { className?: string }) {
  const t = useT()
  const { range, days } = useDateRange()
  const query = useWardAttention(range)
  const mine = query.data?.scope === 'area'
  // One village only: the block would repeat the numbers above, so it is left out
  if (mine && (query.data?.placeCount ?? 0) <= 1) return null

  return (
    <Block
      title={mine ? t('wards.titleMine') : t('wards.title')}
      helper={t('wards.helper')}
      query={query}
      className={className}
      skeleton={<SkeletonRows rows={WARD_ROWS} height="h-11" />}
      action={
        <span className="text-xs text-muted-foreground">
          {days === 1 ? t('range.previousOne') : t('range.previous', { days })}
        </span>
      }
    >
      {query.data && <WardRows data={query.data} />}
    </Block>
  )
}

function WardRows({ data }: { data: WardAttention }) {
  const t = useT()
  const { language } = useLanguage()
  const navigate = useNavigate()
  if (data.items.length === 0)
    return <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t('wards.empty')}</p>

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b">
            <th scope="col" className="px-4 py-2 font-medium">
              {t('wards.ward')}
            </th>
            <th scope="col" className="px-2 py-2 text-right font-medium">
              {t('wards.open')}
            </th>
            <th scope="col" className="px-2 py-2 text-right font-medium">
              {t('wards.overdue')}
            </th>
            <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
              {t('wards.received')}
            </th>
            <th scope="col" className="py-2 pr-4 pl-1 text-right font-medium sm:pl-2">
              {t('wards.change')}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((w) => {
            const name = (language === 'mr' && w.nameMr) || w.name || w.code
            const to = grievancesLink({ status: 'open', ward: w.code })
            return (
              <tr
                key={w.code}
                onClick={() => navigate(to)}
                className="h-11 cursor-pointer border-b last:border-0 hover:bg-muted/50"
              >
                <td className="max-w-[7.5rem] py-2 pr-1 pl-4 sm:max-w-[12rem] sm:pr-2">
                  <Link
                    to={to}
                    onClick={(e) => e.stopPropagation()}
                    title={name}
                    className="block truncate font-medium underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  >
                    {name}
                  </Link>
                </td>
                <td className="px-1 py-2 text-right font-semibold tabular-nums sm:px-2">
                  {number.format(w.openComplaints)}
                </td>
                <td
                  className={cn(
                    'px-1 py-2 text-right tabular-nums sm:px-2',
                    w.overdueComplaints > 0 && 'font-semibold text-critical',
                  )}
                >
                  {number.format(w.overdueComplaints)}
                </td>
                <td className="hidden px-2 py-2 text-right tabular-nums sm:table-cell">
                  {number.format(w.received)}
                </td>
                <td className="py-2 pr-4 pl-1 text-right sm:pl-2">
                  <Change received={w.received} previous={w.previousReceived} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Up / down / no change, always in words; more complaints is the bad direction */
function Change({ received, previous }: { received: number; previous: number }) {
  const t = useT()
  const c = wardChange(received, previous)
  const Icon = c.direction === 'up' ? ArrowUpRight : c.direction === 'down' ? ArrowDownRight : Minus
  const label =
    c.direction === 'same'
      ? t('wards.same')
      : t(c.direction === 'up' ? 'wards.up' : 'wards.down', { value: c.value })
  return (
    <span
      title={`${number.format(previous)} → ${number.format(received)}`}
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap',
        c.direction === 'up' && 'text-critical',
        c.direction === 'down' && 'text-good',
        c.direction === 'same' && 'text-muted-foreground',
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  )
}
