import { CalendarDays, Landmark, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { useConstituency, useElections, type Representative } from '@/api/constituencyApi'
import { Badge } from '@/components/ui/badge'
import { Panel } from '@/components/ui/panel'
import {
  ComplaintTiles,
  ElectionHistory,
  LokSabhaPanel,
  MlaTimeline,
  ProfileFacts,
  QueryState,
  ResultTable,
} from '@/features/dashboard'
import { PartyAvatar, partyColor } from '@/features/dashboard/components/party'
import { useNow } from '@/hooks/use-now'
import { number, percent } from '@/lib/format'

const longDate = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})

export function DashboardPage() {
  const now = useNow(60_000)
  const profile = useConstituency()
  const assembly = useElections('AC')
  const latest = assembly.data?.[0]
  const p = profile.data
  const fact = (key: string) => p?.facts.find((f) => f.key === key)?.value ?? null

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-br from-hero-from to-hero-to text-hero-foreground shadow-card">
        {/* Dot grid and amber glow: decoration only */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_1px_1px,var(--color-hero-foreground)_1px,transparent_0)] [background-size:18px_18px] opacity-[0.07]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 right-[-6rem] size-[26rem] rounded-full bg-accent/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 left-1/3 size-80 rounded-full bg-accent/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex flex-col gap-2">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-80">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 px-2.5 py-0.5 font-semibold text-accent ring-1 ring-accent/40">
                  <Landmark className="size-3.5" aria-hidden />
                  Assembly constituency {p?.acNumber ?? ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" aria-hidden />
                  {longDate.format(now)}
                </span>
              </p>
              <h1 className="flex flex-wrap items-baseline gap-x-3 text-3xl font-bold tracking-tight sm:text-4xl">
                {p ? p.name.en : 'Command Center'}
                {p?.name.mr && (
                  <span lang="mr" className="text-2xl font-semibold text-accent sm:text-3xl">
                    {p.name.mr}
                  </span>
                )}
              </h1>
              <p className="flex items-center gap-1.5 text-sm opacity-80">
                <MapPin className="size-4" aria-hidden />
                {p
                  ? `${p.district} district · ${p.lokSabha} Lok Sabha · ${p.state}`
                  : profile.isError
                    ? 'Constituency profile unavailable'
                    : 'Loading constituency…'}
              </p>
            </div>

            {p && (
              <div className="flex flex-wrap gap-3">
                {p.mla && <PersonCard title="Sitting MLA" person={p.mla} />}
                {p.mp && <PersonCard title="Member of Parliament" person={p.mp} />}
              </div>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-hero-foreground/10 ring-1 ring-hero-foreground/15 sm:grid-cols-4">
            <HeroStat
              label="Registered electors"
              value={
                fact('ac_electors_2024') !== null ? number.format(fact('ac_electors_2024')!) : '—'
              }
              note="2024 roll"
            />
            <HeroStat
              label="Turnout"
              value={percent(latest?.turnout)}
              note={latest ? `Assembly ${latest.year}` : ''}
            />
            <HeroStat
              label="Winning margin"
              value={latest?.margin ? number.format(latest.margin) : '—'}
              note={
                latest?.winners[0]
                  ? `${latest.winners[0].party} over ${latest.runnerUp?.party ?? '—'}`
                  : ''
              }
            />
            <HeroStat
              label="Taluka population"
              value={
                fact('taluka_population') !== null ? number.format(fact('taluka_population')!) : '—'
              }
              note="Census 2011"
            />
          </dl>
        </div>
      </section>

      <ComplaintTiles />

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title={latest ? `Assembly result ${latest.year}` : 'Latest assembly result'}
          code="RSLT"
          className="xl:col-span-2"
          action={latest && <Badge variant="outline">AC {latest.constituencyNo}</Badge>}
        >
          <ResultTable electionId={latest?.id} />
        </Panel>
        <Panel title="Sangamner MLAs since 1957" code="MLA">
          <MlaTimeline />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Assembly elections since 1957" code="HIST" className="xl:col-span-2">
          <ElectionHistory />
        </Panel>
        <Panel title="Shirdi Lok Sabha" code="LS">
          <LokSabhaPanel />
        </Panel>
      </div>

      <Panel title="Constituency profile" code="PROF">
        <QueryState {...profile}>{(data) => <ProfileFacts profile={data} />}</QueryState>
      </Panel>
    </div>
  )
}

function PersonCard({ title, person }: { title: string; person: Representative }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-hero-foreground/10 py-2.5 pr-4 pl-2.5 ring-1 ring-hero-foreground/15 backdrop-blur">
      <PartyAvatar name={person.name} party={person.party} size={40} />
      <div className="min-w-0">
        <p className="text-[11px] tracking-wide uppercase opacity-70">
          {title} · since {person.electedIn}
        </p>
        <p className="font-semibold">{person.name}</p>
        <p className="flex items-center gap-1.5 text-xs opacity-80">
          <span
            className="size-2 rounded-full"
            style={{ background: partyColor(person.party) }}
            aria-hidden
          />
          {person.partyName}
        </p>
      </div>
    </div>
  )
}

function HeroStat({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <div className="flex flex-col gap-0.5 bg-hero-from/40 px-4 py-3">
      <dt className="text-[11px] tracking-wide uppercase opacity-70">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      <dd className="text-[11px] opacity-60">{note}</dd>
    </div>
  )
}
