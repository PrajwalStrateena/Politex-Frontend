import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService } from '@/api/dashboardApi'
import { LIVE } from './live'

/** KPI strip: current state, not affected by the date filter */
export const useDashboardSummary = () =>
  useQuery({ queryKey: dashboardKeys.summary, queryFn: dashboardService.summary, ...LIVE })
