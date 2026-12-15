import {
  ChartLine,
  Newspaper,
  ThumbsUp,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'
import { kpis } from '../data/mock-data'

const icons: Record<string, LucideIcon> = {
  'Poll average': ChartLine,
  'Lead over nearest rival': Trophy,
  'Approval rating': ThumbsUp,
  'Net media sentiment': Newspaper,
  'Funds raised': Wallet,
  'Active volunteers': Users,
}

export function KpiGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((kpi) => (
        <StatTile key={kpi.label} icon={icons[kpi.label]} {...kpi} />
      ))}
    </div>
  )
}
