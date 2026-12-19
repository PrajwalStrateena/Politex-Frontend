import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useComplaints } from '@/api/complaintsApi'
import { mastersService } from '@/api/mastersApi'
import {
  AlertsPanel,
  BreakdownBarsCard,
  DateRangeFilter,
  KpiStrip,
  NeedsActionList,
  TrendChartCard,
} from '@/features/dashboard'
import { Block, SkeletonRows } from '@/features/dashboard/components/block'
import { OverdueChip, StatusChip } from '@/features/grievances'
import { formatDateTime, number } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'

const RECENT = 10

/**
 * One ward (village, prabhag or the council): its numbers, what needs action, alerts, trend and breakdowns,
 * and its latest complaints. The dashboard blocks read the ward from the route (useWardFilter), so every
 * number links to the Grievances list for the same ward.
 */
export function WardPage() {
  const { wardCode = '' } = useParams()
  const { language } = useLanguage()
  const place = useQuery({
    queryKey: ['masters', 'geography', 'get', wardCode],
    queryFn: () => mastersService.get('geography', wardCode),
    enabled: wardCode !== '',
  })
  const name = place.data
    ? (language === 'mr' && (place.data.name as { mr?: string })?.mr) ||
      (place.data.name as { en?: string })?.en ||
      wardCode
    : wardCode

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <MapPin className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{name}</h1>
            <p className="text-sm text-muted-foreground">
              {place.data?.parentName ? `${place.data.parentName} · ` : ''}Ward summary
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link
            to="/map"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden /> Ward map
          </Link>
          <DateRangeFilter />
        </div>
      </div>

      <KpiStrip />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <NeedsActionList className="xl:col-span-7" />
        <AlertsPanel className="xl:col-span-5" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <RecentComplaints ward={wardCode} className="xl:col-span-7" />
        <TrendChartCard className="xl:col-span-5" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <BreakdownBarsCard by="category" className="xl:col-span-6" />
        <BreakdownBarsCard by="department" className="xl:col-span-6" />
      </div>
    </div>
  )
}

function RecentComplaints({ ward, className }: { ward: string; className?: string }) {
  const { language } = useLanguage()
  const query = useComplaints({
    page: 0,
    pageSize: RECENT,
    sort: '-receivedAt',
    filters: { ward },
  })
  const all = `/grievances?status=all&ward=${encodeURIComponent(ward)}&sort=-receivedAt`

  return (
    <Block
      title="Latest complaints"
      helper="Newest first, every status."
      query={query}
      className={className}
      skeleton={<SkeletonRows rows={5} height="h-14" />}
      action={
        query.data ? (
          <span className="text-xs text-muted-foreground">
            {number.format(query.data.total)} in all
          </span>
        ) : undefined
      }
      footer={
        <Link
          to={all}
          className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
        >
          All complaints in this ward <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {query.data?.items.length ? (
        <ul className="divide-y">
          {query.data.items.map((c) => (
            <li key={c.ticketNo}>
              <Link
                to={`/grievances/${c.ticketNo}`}
                className="flex flex-col gap-1 px-4 py-2.5 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset"
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="font-mono font-medium">{c.ticketNo}</span>
                  <StatusChip code={c.status} name={c.statusName} />
                  <span className="text-muted-foreground">
                    {(language === 'mr' && c.placeNameMr) || c.placeName} ·{' '}
                    {formatDateTime(c.receivedAt)}
                  </span>
                  {c.isOverdue && <OverdueChip />}
                </span>
                <span className="line-clamp-1 text-sm">{c.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
          No complaints in this ward yet.
        </p>
      )}
    </Block>
  )
}
