import { CircleCheck, CircleDot, ShieldAlert, TriangleAlert } from 'lucide-react'
import { DivergingBar } from '@/components/charts/diverging-bar'
import { StatusLabel, type StatusTone } from '@/components/ui/status-label'
import { signed } from '@/lib/format'
import { cn } from '@/lib/utils'
import { districts } from '../data/mock-data'
import type { Rating } from '../types'

const ratings: Record<Rating, { label: string; icon: typeof CircleCheck; tone: StatusTone }> = {
  safe: { label: 'Safe', icon: CircleCheck, tone: 'good' },
  lean: { label: 'Lean', icon: CircleDot, tone: 'good' },
  tossup: { label: 'Toss-up', icon: TriangleAlert, tone: 'warning' },
  atRisk: { label: 'At risk', icon: ShieldAlert, tone: 'critical' },
}

const MAX_MARGIN = Math.max(...districts.map((d) => Math.abs(d.margin)))

export function DistrictTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="px-3 py-2 font-medium">District</th>
            <th className="px-3 py-2 font-medium">Region</th>
            <th className="px-3 py-2 text-right font-medium">Our share</th>
            <th className="px-3 py-2 text-right font-medium">Margin</th>
            <th className="w-1/4 px-3 py-2 font-medium">
              <span className="sr-only">Margin chart</span>
            </th>
            <th className="px-3 py-2 text-right font-medium">Swing</th>
            <th className="px-3 py-2 text-right font-medium">Turnout</th>
            <th className="px-3 py-2 font-medium">Rating</th>
          </tr>
        </thead>
        <tbody>
          {districts.map((d) => (
            <tr key={d.name} className="border-b last:border-0 hover:bg-muted/60">
              <td className="px-3 py-2 font-medium whitespace-nowrap">{d.name}</td>
              <td className="px-3 py-2 text-muted-foreground">{d.region}</td>
              <td className="px-3 py-2 text-right tabular-nums">{d.share.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-semibold tabular-nums">
                {signed(d.margin)}
              </td>
              <td className="px-3 py-2">
                <DivergingBar value={d.margin} max={MAX_MARGIN} />
              </td>
              <td
                className={cn(
                  'px-3 py-2 text-right tabular-nums',
                  d.swing >= 0 ? 'text-up' : 'text-down',
                )}
              >
                {signed(d.swing)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{d.turnout}%</td>
              <td className="px-3 py-2">
                <StatusLabel {...ratings[d.rating]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
