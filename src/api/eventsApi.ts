import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './apiClient'
import { notificationKeys } from './notificationsApi'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/events.py
// ---------------------------------------------------------------------------

export type EventStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'ATTENDED' | 'CANCELLED'

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  INVITED: 'Invitation – reply pending',
  ACCEPTED: 'Will attend',
  DECLINED: 'Declined',
  ATTENDED: 'Attended',
  CANCELLED: 'Cancelled',
}

export interface EventType {
  value: string
  label: string
  labelMr: string | null
}

export interface PolitexEvent {
  id: number
  type: string
  typeName: string
  typeNameMr: string | null
  title: string
  /** UTC ISO */
  startsAt: string
  endsAt: string | null
  venue: string | null
  geoId: string | null
  place: string | null
  placeMr: string | null
  status: EventStatus
  remindMinutes: number
  inviterName: string | null
  inviterOrg: string | null
  /** Full number only for roles with pii.reveal; otherwise ******1234 */
  inviterMobile: string | null
  /** YYYY-MM-DD */
  invitedOn: string | null
  notes: string | null
  recordedBy: string | null
  updatedAt: string
}

export interface EventInput {
  type: string
  /** Left out: the API names it from the type and who invited */
  title?: string
  /** India time, 2026-12-20T18:30 */
  startsAt: string
  endsAt?: string | null
  venue?: string | null
  geoId?: string | null
  status: EventStatus
  remindMinutes: number
  inviterName?: string | null
  inviterOrg?: string | null
  /** Left out = keep the saved number */
  inviterMobile?: string
  invitedOn?: string | null
  notes?: string | null
}

export interface EventRange {
  /** YYYY-MM-DD, India dates, both included */
  from: string
  to: string
  status?: string
  type?: string
  search?: string
}

export interface EventSummary {
  pending: number
  today: number
  nextWeek: number
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const eventsService = {
  meta: () => apiClient.get<{ types: EventType[] }>('/events/meta'),
  summary: () => apiClient.get<EventSummary>('/events/summary'),
  list: (range: EventRange) => apiClient.get<{ items: PolitexEvent[] }>('/events', clean(range)),
  create: (body: EventInput) => apiClient.post<{ id: number }>('/events', body),
  update: (id: number, body: EventInput) => apiClient.put<{ id: number }>(`/events/${id}`, body),
  setStatus: (id: number, status: EventStatus) =>
    apiClient.patch<{ id: number; status: EventStatus }>(`/events/${id}/status`, { status }),
  remove: (id: number) => apiClient.delete<void>(`/events/${id}`),
}

export const eventKeys = {
  all: ['events'] as const,
  meta: ['events', 'meta'] as const,
  summary: ['events', 'summary'] as const,
  list: (range: EventRange) => ['events', 'list', range] as const,
}

export const useEventTypes = (enabled = true) =>
  useQuery({ queryKey: eventKeys.meta, queryFn: eventsService.meta, staleTime: Infinity, enabled })

export const useEventSummary = (enabled = true) =>
  useQuery({ queryKey: eventKeys.summary, queryFn: eventsService.summary, enabled })

export const useEvents = (range: EventRange, enabled = true) =>
  useQuery({
    queryKey: eventKeys.list(range),
    queryFn: () => eventsService.list(range),
    placeholderData: keepPreviousData,
    enabled,
  })

/** Saving, a status change or a delete refreshes the calendar, the counts and the bell. */
export function useEventMutations() {
  const client = useQueryClient()
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['events', 'list'] })
    void client.invalidateQueries({ queryKey: eventKeys.summary })
    void client.invalidateQueries({ queryKey: notificationKeys.all })
  }
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: EventInput }) =>
        id ? eventsService.update(id, body) : eventsService.create(body),
      onSuccess: refresh,
    }),
    setStatus: useMutation({
      mutationFn: ({ id, status }: { id: number; status: EventStatus }) =>
        eventsService.setStatus(id, status),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: eventsService.remove, onSuccess: refresh }),
  }
}
