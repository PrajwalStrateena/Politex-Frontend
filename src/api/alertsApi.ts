import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'
import { dashboardKeys } from './dashboardApi'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/alerts.py
// ---------------------------------------------------------------------------

export type AlertStatus = 'unseen' | 'seen' | 'resolved' | 'open' | 'all'
export type AlertSeverity = 'critical' | 'warning' | 'info'

export interface Alert {
  id: number
  rule: string
  ruleName: string
  severity: AlertSeverity
  title: string
  detail: string | null
  raisedAt: string
  metricValue: number | null
  baselineValue: number | null
  /** Set when the alert is about one complaint */
  ticketNo: string | null
  /** Ward or village the alert is about (rising-count alerts) */
  geo: string | null
  placeName: string | null
  placeNameMr: string | null
  category: string | null
  categoryName: string | null
  seenAt: string | null
  seenBy: string | null
  seenByName: string | null
  resolvedAt: string | null
  status: 'unseen' | 'seen' | 'resolved'
}

export interface AlertListParams {
  status: AlertStatus
  rule?: string
  /** Ward code: alerts about that ward or a complaint in it */
  ward?: string
  /** YYYY-MM-DD, India time, on when the alert was raised */
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export const alertsService = {
  list: (params: AlertListParams) =>
    apiClient.get<Paginated<Alert>>(
      '/alerts',
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')),
    ),
  rules: () =>
    apiClient.get<{ value: string; label: string; severity: AlertSeverity; active: boolean }[]>(
      '/alerts/rules',
    ),
  markSeen: (id: number) => apiClient.patch<Alert>(`/alerts/${id}/seen`),
}

export const alertKeys = {
  all: ['alerts'] as const,
  list: (params: AlertListParams) => ['alerts', 'list', params] as const,
  rules: ['alerts', 'rules'] as const,
}

/** Where an alert's complaints are: the one complaint, or the open ones for its place and category */
export function alertComplaintsLink(alert: Alert): string | null {
  if (alert.ticketNo) return `/grievances/${alert.ticketNo}`
  if (!alert.geo) return null
  const query = new URLSearchParams({ status: 'open', ward: alert.geo })
  if (alert.category) query.set('category', alert.category)
  return `/grievances?${query}`
}

export const useAlerts = (params: AlertListParams) =>
  useQuery({
    queryKey: alertKeys.list(params),
    queryFn: () => alertsService.list(params),
    placeholderData: keepPreviousData,
  })

export const useAlertRules = () =>
  useQuery({ queryKey: alertKeys.rules, queryFn: alertsService.rules, staleTime: Infinity })

/** Mark seen; the alert lists, the dashboard panel and the "Unseen alerts" number all refresh. */
export function useMarkAlertSeen() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => alertsService.markSeen(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: alertKeys.all })
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.summary })
    },
  })
}
