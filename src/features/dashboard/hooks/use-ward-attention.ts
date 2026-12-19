import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService, type DateRange } from '@/api/dashboardApi'
import { LIVE } from './live'
import { useFilter } from './use-ward-filter'

export const WARD_ROWS = 5

/** Wards with the most open complaints; change compares the range with the period just before it */
export function useWardAttention(dates: DateRange) {
  const filter = useFilter(dates)
  return useQuery({
    queryKey: dashboardKeys.wards(filter),
    queryFn: () => dashboardService.wards(filter, WARD_ROWS),
    ...LIVE,
  })
}
