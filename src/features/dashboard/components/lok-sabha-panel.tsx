import { useElections, useLokSabhaSegments } from '@/api/constituencyApi'
import { cn } from '@/lib/utils'
import { number, percent } from '@/lib/format'
import { PartyTag, partyColor } from './party'
import { QueryState } from './query-state'
import { constituency } from '@/api/referenceApi'

/** The Lok Sabha seat: latest result and its assembly segments. */
export function LokSabhaPanel() {
  const elections = useElections('PC')
  const segments = useLokSabhaSegments()
  return (
    <div className="flex flex-col">
      <QueryState {...elections}>
        {(list) => {
          const latest = list[0]
          if (!latest)
            return <p className="p-4 text-xs text-muted-foreground">No results loaded.</p>
          return (
            <div className="flex flex-col gap-2 px-4 py-3">
              <p className="text-xs text-muted-foreground">
                {latest.year} · turnout {percent(latest.turnout)} · margin{' '}
                {latest.margin ? number.format(latest.margin) : '—'}
              </p>
              {[...latest.winners, ...(latest.runnerUp ? [latest.runnerUp] : [])].map((c) => (
                <div key={c.position} className="flex flex-col gap-1">
                  <p className="flex items-center justify-between gap-3 text-xs">
                    <span
                      className={cn('min-w-0 truncate', c.isWinner && 'font-semibold')}
                      title={c.name}
                    >
                      {c.name}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {number.format(c.votes)}{' '}
                      <span className="text-muted-foreground">· {percent(c.share)}</span>
                    </span>
                  </p>
                  <span className="flex items-center gap-2">
                    <PartyTag code={c.party} name={c.partyName} />
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${c.share ?? 0}%`, background: partyColor(c.party) }}
                      />
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )
        }}
      </QueryState>
      <QueryState {...segments}>
        {(rows) => (
          <table className="w-full border-t text-xs">
            <caption className="px-4 pt-3 pb-1 text-left text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Assembly segments
            </caption>
            <tbody>
              {rows.map((s) => (
                <tr
                  key={s.acNumber}
                  className={cn(
                    'border-b last:border-0',
                    s.acNumber === constituency()?.acNumber && 'bg-accent/10 font-medium',
                  )}
                >
                  <td className="px-4 py-1.5 text-muted-foreground tabular-nums">{s.acNumber}</td>
                  <td className="px-2 py-1.5">
                    {s.name}
                    {s.reservation && (
                      <span className="text-muted-foreground"> ({s.reservation})</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5">{s.mla}</td>
                  <td className="px-4 py-1.5 text-right">
                    {s.party && <PartyTag code={s.party} name={s.partyName} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </QueryState>
    </div>
  )
}
