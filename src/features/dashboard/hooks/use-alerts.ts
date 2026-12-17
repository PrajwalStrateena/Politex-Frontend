import { useQuery } from '@tanstack/react-query'
import { alertKeys, alertsService, type AlertListParams } from '@/api/alertsApi'
import { LIVE } from './live'

const PANEL: AlertListParams = { status: 'unseen', pageSize: 3 }

/** Dashboard panel: the 3 newest unseen alerts (seen ones stay on /alerts) */
export const useAlertsPanel = () =>
  useQuery({ queryKey: alertKeys.list(PANEL), queryFn: () => alertsService.list(PANEL), ...LIVE })
