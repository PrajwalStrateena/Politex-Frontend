import { useQuery } from '@tanstack/react-query'
import {
  dashboardKeys,
  dashboardService,
  type BreakdownBy,
  type DateRange,
} from '@/api/dashboardApi'
import { LIVE } from './live'

export const BREAKDOWN_ROWS = 5

/** Complaints received in the range by category or office: top 5 and "Other" */
export const useBreakdown = (by: BreakdownBy, range: DateRange) =>
  useQuery({
    queryKey: dashboardKeys.breakdown(by, range),
    queryFn: () => dashboardService.breakdown(by, range, BREAKDOWN_ROWS),
    ...LIVE,
  })
