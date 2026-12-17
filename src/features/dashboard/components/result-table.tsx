import { Trophy } from 'lucide-react'
import { useElection } from '@/api/constituencyApi'
import { number, percent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PartyTag, partyColor } from './party'
import { QueryState } from './query-state'

/** One election: who won and by how much, the head-to-head, then every itemised candidate. */
export function ResultTable({ electionId }: { electionId: number | undefined }) {
  const query = useElection(electionId)
  return (
    <QueryState {...query} isPending={query.isPending && electionId !== undefined}>
      {(e) => {
        const real = e.candidates.filter((c) => c.party !== 'NOTA')
        const [winner, runnerUp] = real
        const others = 100 - (winner?.share ?? 0) - (runnerUp?.share ?? 0)
        const max = Math.max(...e.candidates.map((c) => c.share ?? 0), 1)
        return (
          <div className="flex flex-col">
            {winner && runnerUp && (
              <div className="flex flex-col gap-3 border-b p-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-10 items-center justify-center rounded-xl text-on-accent"
                      style={{ background: partyColor(winner.party) }}
                    >
                      <Trophy className="size-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-xs text-muted-foreground">Winner</p>
                      <p className="text-lg leading-tight font-semibold">
                        {winner.name}{' '}
                        <span className="text-sm font-normal text-muted-foreground">
                          {winner.partyName}
                        </span>
                      </p>
                    </div>
                  </div>
                  <p className="text-right">
                    <span className="block text-xs text-muted-foreground">Won by</span>
                    <span className="text-2xl font-semibold tracking-tight tabular-nums">
                      {e.margin ? number.format(e.margin) : '—'}
                    </span>
                    <span className="text-xs text-muted-foreground"> votes</span>
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span
                      style={{ width: `${winner.share}%`, background: partyColor(winner.party) }}
                    />
                    <span className="w-0.5 bg-card" />
                    <span
                      style={{
                        width: `${runnerUp.share}%`,
                        background: partyColor(runnerUp.party),
                      }}
                    />
                    <span style={{ width: `${Math.max(others, 0)}%` }} />
                  </div>
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5">
                      <PartyTag code={winner.party} name={winner.partyName} />
                      <span className="font-semibold tabular-nums">{percent(winner.share)}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-semibold tabular-nums">{percent(runnerUp.share)}</span>
                      <span className="text-muted-foreground">{runnerUp.name}</span>
                      <PartyTag code={runnerUp.party} name={runnerUp.partyName} />
                    </span>
                  </div>
                </div>

                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <Fact label="Electors" value={e.electors ? number.format(e.electors) : '—'} />
                  <Fact label="Turnout" value={percent(e.turnout)} />
                  <Fact
                    label="Valid votes"
                    value={e.validVotes ? number.format(e.validVotes) : '—'}
                  />
                </dl>
              </div>
            )}

            <ul className="flex flex-col">
              {e.candidates.map((c) => (
                <li
                  key={c.position}
                  className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 last:border-0 sm:grid-cols-[1.25rem_minmax(0,14rem)_minmax(0,1fr)_5.5rem]"
                >
                  <span className="text-xs text-muted-foreground tabular-nums">{c.position}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={cn('truncate text-sm', c.isWinner && 'font-semibold')}>
                      {c.name}
                    </span>
                    <PartyTag code={c.party} name={c.partyName} />
                  </span>
                  <span className="order-last col-span-2 col-start-2 flex items-center gap-2 sm:order-none sm:col-span-1 sm:col-start-auto">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${((c.share ?? 0) / max) * 100}%`,
                          background: partyColor(c.party),
                        }}
                      />
                    </span>
                    <span className="w-14 text-right text-xs tabular-nums">{percent(c.share)}</span>
                  </span>
                  <span className="text-right text-sm font-medium tabular-nums">
                    {number.format(c.votes)}
                  </span>
                </li>
              ))}
            </ul>

            {(e.otherVotes || e.notes || e.source) && (
              <p className="border-t px-4 py-2 text-[11px] text-muted-foreground">
                {e.otherVotes
                  ? `${number.format(e.otherVotes)} valid votes went to other candidates. `
                  : ''}
                {e.notes && !e.otherVotes ? `${e.notes} ` : ''}
                {e.source && (
                  <>
                    Source:{' '}
                    <a href={e.source.url} target="_blank" rel="noreferrer" className="underline">
                      {e.source.publisher}
                    </a>
                  </>
                )}
              </p>
            )}
          </div>
        )
      }}
    </QueryState>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
