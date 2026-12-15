import { LineChart } from '@/components/charts/line-chart'
import { shortDate } from '@/lib/format'
import { candidates, pollHistory } from '../data/mock-data'

/** Weekly polling average for the three leading candidates. */
export function PollChart() {
  return (
    <LineChart
      data={pollHistory}
      series={candidates}
      ariaLabel="Weekly polling average over the last 26 weeks"
      formatDate={(d) => `Week of ${shortDate.format(d)}`}
    />
  )
}
