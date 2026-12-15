import { CalendarClock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Panel } from '@/components/ui/panel'
import {
  AgendaPanel,
  AlertsPanel,
  alerts,
  DistrictTable,
  ELECTION_DATE,
  IssueBars,
  KpiGrid,
  NewsFeed,
  PollChart,
  Ticker,
} from '@/features/dashboard'
import { useNow } from '@/hooks/use-now'

const longDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

export function DashboardPage() {
  const now = useNow(60_000)
  const daysToElection = Math.max(
    0,
    Math.ceil((ELECTION_DATE.getTime() - now.getTime()) / 86_400_000),
  )
  const criticalCount = alerts.filter((a) => a.level === 'critical').length

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-hero-from to-hero-to p-5 text-hero-foreground shadow-card sm:p-6">
        <div
          className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-accent/20 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium opacity-75">{longDate.format(now)}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Command Center</h1>
            <p className="mt-1 text-sm opacity-80">Polling, media, field and finance at a glance</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-hero-foreground/30 px-2.5 py-1 text-[11px] opacity-90">
              Sample data
            </span>
            <div className="flex items-center gap-3 rounded-xl bg-hero-foreground/10 px-4 py-2.5 ring-1 ring-hero-foreground/20 backdrop-blur">
              <CalendarClock className="size-5 opacity-90" aria-hidden />
              <span className="text-3xl font-bold tabular-nums">{daysToElection}</span>
              <span className="text-xs leading-tight opacity-80">
                days to
                <br />
                election
              </span>
            </div>
          </div>
        </div>
      </div>

      <Ticker />

      <KpiGrid />

      <div className="grid gap-3 xl:grid-cols-3">
        <Panel title="Polling average" code="POLL" className="xl:col-span-2">
          <PollChart />
        </Panel>
        <Panel
          title="Alerts"
          code="ALRT"
          action={criticalCount > 0 && <Badge variant="critical">{criticalCount} critical</Badge>}
        >
          <AlertsPanel />
        </Panel>
      </div>

      <div className="grid gap-3 xl:grid-cols-3">
        <Panel title="District battleground" code="DIST" className="xl:col-span-2">
          <DistrictTable />
        </Panel>
        <Panel title="Top voter issues" code="ISSU">
          <IssueBars />
        </Panel>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="News & sentiment" code="NEWS">
          <NewsFeed />
        </Panel>
        <Panel title="Today's agenda" code="AGND">
          <AgendaPanel now={now} />
        </Panel>
      </div>
    </div>
  )
}
