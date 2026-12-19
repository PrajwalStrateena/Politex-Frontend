import { useQuery } from '@tanstack/react-query'
import {
  dashboardKeys,
  dashboardService,
  type BreakdownBy,
  type DateRange,
} from '@/api/dashboardApi'
import { LIVE } from './live'
import { useFilter } from './use-ward-filter'

export const BREAKDOWN_ROWS = 5

/** Complaints received in the range by category or office: top 5 and "Other" */
export function useBreakdown(by: BreakdownBy, dates: DateRange) {
  const filter = useFilter(dates)
  return useQuery({
    queryKey: dashboardKeys.breakdown(by, filter),
    queryFn: () => dashboardService.breakdown(by, filter, BREAKDOWN_ROWS),
    ...LIVE,
  })
}
