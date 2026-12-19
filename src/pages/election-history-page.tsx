import { History } from 'lucide-react'
import { useConstituency, useElections } from '@/api/constituencyApi'
import { Panel } from '@/components/ui/panel'
import {
  ElectionHistory,
  LokSabhaPanel,
  MlaTimeline,
  ProfileFacts,
  QueryState,
  ResultTable,
} from '@/features/dashboard'
import { useT } from '@/lib/i18n'
import { constituency } from '@/api/referenceApi'

/** The constituency's assembly and Lok Sabha results (moved off the dashboard). */
export function ElectionHistoryPage() {
  const t = useT()
  const profile = useConstituency()
  const assembly = useElections('AC')
  const latest = assembly.data?.[0]
  const p = profile.data

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <History className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('elections.title')}</h1>
          {p && (
            <p className="text-sm text-muted-foreground">
              {t('elections.subtitle', {
                name: p.name.en,
                number: p.acNumber,
                lokSabha: p.lokSabha,
              })}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title={latest ? t('elections.result', { year: latest.year }) : t('elections.title')}
          className="xl:col-span-2"
        >
          <ResultTable electionId={latest?.id} />
        </Panel>
        <Panel title={t('elections.mlas')}>
          <MlaTimeline />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={t('elections.history')} className="xl:col-span-2">
          <ElectionHistory />
        </Panel>
        <Panel
          title={t('elections.lokSabha', { name: p?.lokSabha ?? constituency()?.lokSabha ?? '' })}
        >
          <LokSabhaPanel />
        </Panel>
      </div>

      <Panel title={t('elections.facts')}>
        <QueryState {...profile}>{(data) => <ProfileFacts profile={data} />}</QueryState>
      </Panel>
    </div>
  )
}
