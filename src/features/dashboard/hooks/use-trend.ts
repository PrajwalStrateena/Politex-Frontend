import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService, type DateRange } from '@/api/dashboardApi'
import { LIVE } from './live'

/** Received vs resolved per India day in the range */
export const useTrend = (range: DateRange) =>
  useQuery({
    queryKey: dashboardKeys.trend(range),
    queryFn: () => dashboardService.trend(range),
    ...LIVE,
  })
