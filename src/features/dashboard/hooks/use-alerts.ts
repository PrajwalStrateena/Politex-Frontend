import { useQuery } from '@tanstack/react-query'
import { alertKeys, alertsService, type AlertListParams } from '@/api/alertsApi'
import { LIVE } from './live'
import { useWardFilter } from './use-ward-filter'

const PANEL: AlertListParams = { status: 'unseen', pageSize: 3 }

/** Dashboard panel: the 3 newest unseen alerts (seen ones stay on /alerts) */
export function useAlertsPanel() {
  const { ward } = useWardFilter()
  const params = ward ? { ...PANEL, ward } : PANEL
  return useQuery({
    queryKey: alertKeys.list(params),
    queryFn: () => alertsService.list(params),
    ...LIVE,
  })
}
