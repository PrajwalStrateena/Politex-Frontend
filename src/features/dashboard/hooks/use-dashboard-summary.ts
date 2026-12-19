import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService } from '@/api/dashboardApi'
import { LIVE } from './live'
import { useWardFilter } from './use-ward-filter'

/** KPI strip: current state, not affected by the date filter (the ward filter applies) */
export function useDashboardSummary() {
  const { ward } = useWardFilter()
  return useQuery({
    queryKey: ward ? [...dashboardKeys.summary, ward] : dashboardKeys.summary,
    queryFn: () => dashboardService.summary(ward),
    ...LIVE,
  })
}
