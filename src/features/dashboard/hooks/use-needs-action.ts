import { useQuery } from '@tanstack/react-query'
import { dashboardKeys, dashboardService } from '@/api/dashboardApi'
import { LIVE } from './live'
import { useWardFilter } from './use-ward-filter'

export const NEEDS_ACTION_ROWS = 5

/** Open complaints that are overdue, due within 24 h or Critical/High; overdue first, then due date */
export function useNeedsAction() {
  const { ward } = useWardFilter()
  return useQuery({
    queryKey: ward ? [...dashboardKeys.needsAction, ward] : dashboardKeys.needsAction,
    queryFn: () => dashboardService.needsAction(NEEDS_ACTION_ROWS, ward),
    ...LIVE,
  })
}
