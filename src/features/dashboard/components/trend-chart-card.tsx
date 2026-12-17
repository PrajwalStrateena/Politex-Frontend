import { Table2 } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import type { Trend } from '@/api/dashboardApi'
import { LineChart } from '@/components/charts/line-chart'
import { Button } from '@/components/ui/button'
import { number } from '@/lib/format'
import { DATE_LOCALE, useLanguage, useT } from '@/lib/i18n'
import { useDateRange } from '../hooks/use-date-range'
import { useTrend } from '../hooks/use-trend'
import { Block } from './block'

/** India calendar day as a Date at India midnight, so the formatters above show that same day */
const indiaDate = (day: string) => new Date(`${day}T00:00:00+05:30`)

/** A gridline step that gives about four lines whatever the counts */
const step = (max: number) => Math.max(1, Math.ceil(max / 4))

/** Received vs resolved per day, with the same numbers as one sentence and, on request, a table. */
export function TrendChartCard({ className }: { className?: string }) {
  const t = useT()
  const { range, days } = useDateRange()
  const query = useTrend(range)

  return (
    <Block
      title={t('trend.title')}
      helper={t('trend.helperDays', { days })}
      query={query}
      className={className}
      skeleton={<div className="m-4 h-[17rem] animate-pulse rounded-lg bg-muted" />}
    >
      {query.data && <TrendBody data={query.data} />}
    </Block>
  )
}

function TrendBody({ data }: { data: Trend }) {
  const t = useT()
  const { language } = useLanguage()
  const { dayMonth, dayMonthYear } = useMemo(() => {
    const locale = DATE_LOCALE[language]
    const zone = { timeZone: 'Asia/Kolkata' } as const
    return {
      dayMonth: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', ...zone }),
      dayMonthYear: new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...zone,
      }),
    }
  }, [language])
  const tableId = useId()
  const [showTable, setShowTable] = useState(false)
  const points = data.series.map((p) => ({
    date: indiaDate(p.date),
    received: p.received,
    resolved: p.resolved,
  }))
  const peak = data.series.reduce((a, b) => (b.received > a.received ? b : a), data.series[0]!)
  const max = Math.max(1, ...data.series.flatMap((p) => [p.received, p.resolved]))
  const format = (d: string) => dayMonthYear.format(indiaDate(d))

  return (
    <div className="flex flex-col">
      {points.length >= 2 ? (
        <LineChart
          data={points}
          series={[
            { key: 'received', label: t('trend.received'), color: 'var(--color-series-1)' },
            { key: 'resolved', label: t('trend.resolved'), color: 'var(--color-series-3)' },
          ]}
          ariaLabel={t('trend.aria', { from: format(data.from), to: format(data.to) })}
          height={200}
          yStep={step(max)}
          formatValue={(v) => number.format(v)}
          formatTick={(v) => number.format(v)}
          formatDate={(d) => dayMonthYear.format(d)}
          formatAxisDate={(d) => dayMonth.format(d)}
        />
      ) : (
        <p className="px-4 pt-4 text-xs text-muted-foreground">{t('trend.oneDay')}</p>
      )}
      {/* The same numbers in words, for everyone and for screen readers */}
      <p className="px-4 pb-3 text-sm">
        {t('trend.summary', {
          received: number.format(data.received),
          resolved: number.format(data.resolved),
          from: format(data.from),
          to: format(data.to),
        })}{' '}
        {peak && peak.received > 0 && data.days > 1 && (
          <span className="text-muted-foreground">
            {t('trend.peak', { date: format(peak.date), count: number.format(peak.received) })}
          </span>
        )}
      </p>
      <div className="border-t px-4 py-2">
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((s) => !s)}
        >
          <Table2 className="size-4" aria-hidden />
          {showTable ? t('trend.hideTable') : t('trend.showTable')}
        </Button>
      </div>
      {showTable && (
        <div id={tableId} className="max-h-64 overflow-auto border-t">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-card text-left text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-4 py-2 font-medium">
                  {t('trend.date')}
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  {t('trend.received')}
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  {t('trend.resolved')}
                </th>
              </tr>
            </thead>
            <tbody>
              {[...data.series].reverse().map((p) => (
                <tr key={p.date} className="border-b last:border-0">
                  <th scope="row" className="px-4 py-1.5 text-left font-normal">
                    {format(p.date)}
                  </th>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {number.format(p.received)}
                  </td>
                  <td className="px-4 py-1.5 text-right tabular-nums">
                    {number.format(p.resolved)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
