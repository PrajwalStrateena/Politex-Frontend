import { useElections } from '@/api/constituencyApi'
import { LineChart } from '@/components/charts/line-chart'
import { number, percent } from '@/lib/format'
import { PartyTag } from './party'
import { QueryState } from './query-state'

const yearOnly = (d: Date) => String(d.getFullYear())

/** The constituency's assembly results by year: turnout and the winner's share, then a table. */
export function ElectionHistory() {
  const query = useElections('AC')
  return (
    <QueryState {...query}>
      {(elections) => {
        const singleSeat = elections.filter((e) => e.seats === 1)
        const points = [...singleSeat]
          .reverse()
          .filter((e) => e.turnout !== null && e.winners[0]?.share != null)
          .map((e) => ({
            date: new Date(e.year, 0, 1),
            turnout: e.turnout!,
            winner: e.winners[0]!.share!,
          }))
        return (
          <div className="flex flex-col">
            <LineChart
              data={points}
              series={[
                { key: 'turnout', label: 'Turnout', color: 'var(--color-series-1)' },
                { key: 'winner', label: "Winner's vote share", color: 'var(--color-series-2)' },
              ]}
              ariaLabel="Turnout and winner's vote share in the constituency's assembly elections, by year"
              height={220}
              yStep={10}
              formatValue={(v) => `${v.toFixed(1)}%`}
              formatDate={yearOnly}
              formatAxisDate={yearOnly}
            />
            <div className="max-h-72 overflow-auto border-t">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Year</th>
                    <th className="px-3 py-2 font-medium">Winner</th>
                    <th className="px-3 py-2 text-right font-medium">Share</th>
                    <th className="px-3 py-2 font-medium">Runner-up</th>
                    <th className="px-3 py-2 text-right font-medium">Margin</th>
                    <th className="px-4 py-2 text-right font-medium">Turnout</th>
                  </tr>
                </thead>
                <tbody>
                  {elections.map((e) => (
                    <tr key={e.id} className="border-b last:border-0">
                      <td className="px-4 py-2 font-medium tabular-nums">{e.year}</td>
                      <td className="px-3 py-2">
                        {e.winners.map((w) => (
                          <span key={w.position} className="mr-2 inline-flex items-center gap-1.5">
                            {w.name}
                            <PartyTag code={w.party} name={w.partyName} />
                          </span>
                        ))}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {e.winners.length === 1 ? percent(e.winners[0]!.share) : '—'}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {e.runnerUp ? `${e.runnerUp.name} (${e.runnerUp.party})` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {e.margin ? number.format(e.margin) : '—'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{percent(e.turnout)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t px-4 py-2 text-[11px] text-muted-foreground">
              1957 was a two-member seat (Bombay State), so it is left out of the chart.
            </p>
          </div>
        )
      }}
    </QueryState>
  )
}
