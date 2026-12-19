import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService, type DateRange } from '@/api/dashboardApi'
import { LIVE } from './live'
import { useFilter } from './use-ward-filter'

/** Received vs resolved per India day in the range */
export function useTrend(dates: DateRange) {
  const filter = useFilter(dates)
  return useQuery({
    queryKey: dashboardKeys.trend(filter),
    queryFn: () => dashboardService.trend(filter),
    ...LIVE,
  })
}
