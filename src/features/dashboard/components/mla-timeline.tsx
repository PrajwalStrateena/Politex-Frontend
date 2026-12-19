import { useRepresentatives, type Representative } from '@/api/constituencyApi'
import { PartyAvatar, PartyTag, partyColor } from './party'
import { QueryState } from './query-state'

interface Tenure {
  name: string
  party: string
  partyName: string
  years: number[]
}

/** Consecutive wins by the same person and party become one entry: "1990–2019 · 7 terms". */
function tenures(rows: Representative[]): Tenure[] {
  const out: Tenure[] = []
  for (const r of [...rows].sort((a, b) => (a.year ?? 0) - (b.year ?? 0))) {
    const last = out.at(-1)
    if (last && last.name === r.name && last.party === r.party) last.years.push(r.year!)
    else out.push({ name: r.name, party: r.party, partyName: r.partyName, years: [r.year!] })
  }
  return out.reverse()
}

/** The constituency's MLAs as a timeline, newest first; the sitting MLA is highlighted. */
export function MlaTimeline() {
  const query = useRepresentatives('MLA')
  return (
    <QueryState {...query}>
      {(rows) => (
        <ol className="relative flex flex-col px-4 py-3">
          <span className="absolute top-6 bottom-6 left-[2.25rem] w-px bg-border" aria-hidden />
          {tenures(rows).map((t, i) => {
            const first = t.years[0]!
            const last = t.years.at(-1)!
            const current = i === 0
            return (
              <li key={`${t.name}-${first}`} className="relative flex items-center gap-3 py-2">
                {current ? (
                  <PartyAvatar name={t.name} party={t.party} size={40} />
                ) : (
                  <span className="flex w-10 shrink-0 justify-center" aria-hidden>
                    <span
                      className="size-3 rounded-full ring-4 ring-card"
                      style={{ background: partyColor(t.party) }}
                    />
                  </span>
                )}
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span
                        className={current ? 'truncate text-sm font-semibold' : 'truncate text-sm'}
                        title={t.name}
                      >
                        {t.name}
                      </span>
                      {current && (
                        <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">
                          Sitting MLA
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {first === last ? `Elected ${first}` : `${first}–${last}`}
                      {t.years.length > 1 && ` · ${t.years.length} terms`}
                    </span>
                  </span>
                  <PartyTag code={t.party} name={t.partyName} />
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </QueryState>
  )
}
