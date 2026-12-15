import { BarList } from '@/components/charts/bar-list'
import { signed } from '@/lib/format'
import { issues } from '../data/mock-data'

/** Share of voters naming each issue a top-3 concern. */
export function IssueBars() {
  return (
    <BarList
      items={issues.map((issue) => ({
        label: issue.name,
        value: issue.share,
        detail: `(${signed(issue.change, 0)} pts vs last month)`,
      }))}
    />
  )
}
