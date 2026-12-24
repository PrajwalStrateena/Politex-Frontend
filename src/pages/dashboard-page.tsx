import { ChevronDown, EyeOff, LayoutDashboard, Sparkles } from 'lucide-react'
import { useId, useState } from 'react'
import { aiService, useAiStatus } from '@/api/aiApi'
import { useMe } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { AiDraftDialog } from '@/features/ai/components/ai-draft-dialog'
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
  WardFilter,
} from '@/features/dashboard'
import { useBreakdownsHidden } from '@/features/dashboard/hooks/use-breakdowns-hidden'
import { useDashboardSummary } from '@/features/dashboard/hooks/use-dashboard-summary'
import { useLastUpdated } from '@/features/dashboard/hooks/use-last-updated'
import { useWardFilter } from '@/features/dashboard/hooks/use-ward-filter'
import { useLanguage, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { constituency } from '@/api/referenceApi'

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
  const { ward } = useWardFilter()
  const ai = useAiStatus()
  const { language } = useLanguage()
  const [briefing, setBriefing] = useState(false)
  // Nothing logged yet at all (a ward with no complaints still shows the blocks, at zero)
  const noComplaints = summary.data?.totalComplaints === 0 && !ward
  // Field staff see their own area; a breakdown by government office says little about one area
  const areaOnly = Boolean(me.data?.geoScope)
  const operator = role === 'OPERATOR'
  const [breakdownsHidden, setBreakdownsHidden] = useBreakdownsHidden(me.data?.code)
  // Phones show the first three rows; the rest waits behind "Show more"
  const [more, setMore] = useState(false)
  const moreId = useId()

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
                area: summary.data?.areaName ?? me.data?.geoScopeName ?? constituency()?.name ?? '',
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
          {!noComplaints && (
            <div className="flex flex-wrap items-start gap-3 sm:justify-end">
              {ai.data?.available && (
                <Button variant="outline" onClick={() => setBriefing(true)}>
                  <Sparkles className="size-4 text-accent" aria-hidden /> AI briefing
                </Button>
              )}
              <WardFilter />
              <DateRangeFilter />
            </div>
          )}
        </div>
      </div>

      {/* Operators work the list first; everyone else gets the numbers first */}
      {operator ? [work, kpi] : [kpi, work]}

      {!noComplaints && (
        <>
          {/* Date-filtered: where complaints come from and how fast they are handled */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <WardAttentionTable className="xl:col-span-7" />
            <TrendChartCard className="xl:col-span-5" />
          </div>
        </>
      )}

      <button
        type="button"
        aria-expanded={more}
        aria-controls={moreId}
        onClick={() => setMore((m) => !m)}
        className="flex h-10 items-center justify-center gap-2 rounded-xl border bg-card text-sm font-medium shadow-card hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none sm:hidden"
      >
        {more ? t('dashboard.showLess') : t('dashboard.showMore')}
        <ChevronDown
          className={cn('size-4 transition-transform', more && 'rotate-180')}
          aria-hidden
        />
      </button>

      <div id={moreId} className={cn('flex flex-col gap-4', !more && 'max-sm:hidden')}>
        {!noComplaints && operator && (
          <button
            type="button"
            aria-pressed={breakdownsHidden}
            onClick={() => setBreakdownsHidden(!breakdownsHidden)}
            className="inline-flex items-center gap-1.5 self-end rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            <EyeOff className="size-3.5" aria-hidden />
            {breakdownsHidden ? t('breakdown.show') : t('breakdown.hide')}
          </button>
        )}
        {!noComplaints && !(operator && breakdownsHidden) && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <BreakdownBarsCard
              by="category"
              className={areaOnly ? 'xl:col-span-12' : 'xl:col-span-6'}
            />
            {!areaOnly && <BreakdownBarsCard by="department" className="xl:col-span-6" />}
          </div>
        )}
        <SittingMlaLine />
      </div>
      {briefing && (
        <AiDraftDialog
          title="AI briefing"
          description="What needs attention, written from the dashboard figures (counts only, no complaint text)."
          run={(lang) => aiService.briefing(lang, ward)}
          defaultLanguage={language}
          markdown
          onClose={() => setBriefing(false)}
        />
      )}
    </div>
  )
}
