import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/notifications.py
// ---------------------------------------------------------------------------

export type NotificationKind =
  | 'INVITE_NEW'
  | 'EVENT_ADDED'
  | 'CHANGED'
  | 'CANCELLED'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'REMINDER_DAY'
  | 'REMINDER_SOON'

export interface AppNotification {
  id: number
  kind: NotificationKind
  title: string
  detail: string | null
  /** In-app path, e.g. /events?date=2026-12-20&event=4 */
  link: string | null
  eventId: number | null
  createdAt: string
  read: boolean
}

export const notificationsService = {
  list: () => apiClient.get<{ items: AppNotification[]; unread: number }>('/notifications'),
  markRead: (id: number) => apiClient.post<void>(`/notifications/${id}/read`),
  markAllRead: () => apiClient.post<void>('/notifications/read-all'),
}

export const notificationKeys = {
  all: ['notifications'] as const,
}

/** How often the bell asks for new notifications; reminders are raised every 5 minutes */
export const NOTIFICATION_POLL_MS = 60_000

export const useNotifications = () =>
  useQuery({
    queryKey: notificationKeys.all,
    queryFn: notificationsService.list,
    refetchInterval: NOTIFICATION_POLL_MS,
    refetchIntervalInBackground: true,
  })

export function useNotificationMutations() {
  const client = useQueryClient()
  const refresh = () => client.invalidateQueries({ queryKey: notificationKeys.all })
  return {
    markRead: useMutation({ mutationFn: notificationsService.markRead, onSuccess: refresh }),
    markAllRead: useMutation({ mutationFn: notificationsService.markAllRead, onSuccess: refresh }),
  }
}
