import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService, type DateRange } from '@/api/dashboardApi'
import { LIVE } from './live'

export const WARD_ROWS = 5

/** Wards with the most open complaints; change compares the range with the period just before it */
export const useWardAttention = (range: DateRange) =>
  useQuery({
    queryKey: dashboardKeys.wards(range),
    queryFn: () => dashboardService.wards(range, WARD_ROWS),
    ...LIVE,
  })
