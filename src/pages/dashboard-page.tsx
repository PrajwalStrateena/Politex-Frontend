import { LayoutDashboard } from 'lucide-react'
import { useMe } from '@/api/authApi'
import {
  AlertsPanel,
  BreakdownBarsCard,
  DateRangeFilter,
  EmptyDashboard,
  KpiStrip,
  NeedsActionList,
  SittingMlaLine,
  TrendChartCard,
  WardAttentionTable,
} from '@/features/dashboard'
import { useDashboardSummary } from '@/features/dashboard/hooks/use-dashboard-summary'
import { useLastUpdated } from '@/features/dashboard/hooks/use-last-updated'
import { useT } from '@/lib/i18n'

const time = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Kolkata',
})

/**
 * What needs action now. A thin page: it orders the blocks for the user's role; each block loads
 * its own data and has its own loading, empty and error state.
 */
export function DashboardPage() {
  const t = useT()
  const me = useMe()
  const summary = useDashboardSummary()
  const updated = useLastUpdated()
  const role = me.data?.role
  const noComplaints = summary.data?.totalComplaints === 0
  // Field staff see their own area; a breakdown by government office says little about one area
  const areaOnly = Boolean(me.data?.geoScope)

  const kpi = <KpiStrip key="kpi" />
  const work = noComplaints ? (
    <EmptyDashboard key="work" />
  ) : (
    <div key="work" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <NeedsActionList className="xl:col-span-7" />
      <AlertsPanel className="xl:col-span-5" />
    </div>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <LayoutDashboard className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('dashboard.title')}</h1>
            <p className="text-sm text-muted-foreground">
              {t('dashboard.subtitle', {
                area: summary.data?.areaName ?? me.data?.geoScopeName ?? 'Sangamner',
              })}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          {updated > 0 && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {t('dashboard.updated', { time: time.format(updated) })}
            </p>
          )}
          {!noComplaints && <DateRangeFilter />}
        </div>
      </div>

      {/* Operators work the list first; everyone else gets the numbers first */}
      {role === 'OPERATOR' ? [work, kpi] : [kpi, work]}

      {!noComplaints && (
        <>
          {/* Date-filtered: where complaints come from and how fast they are handled */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <WardAttentionTable className="xl:col-span-7" />
            <TrendChartCard className="xl:col-span-5" />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <BreakdownBarsCard
              by="category"
              className={areaOnly ? 'xl:col-span-12' : 'xl:col-span-6'}
            />
            {!areaOnly && <BreakdownBarsCard by="department" className="xl:col-span-6" />}
          </div>
        </>
      )}

      <SittingMlaLine />
    </div>
  )
}
