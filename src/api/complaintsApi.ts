import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { env } from '@/lib/env'
import { apiClient, type Paginated } from './apiClient'
import type { Option } from './mastersApi'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/complaints.py
// ---------------------------------------------------------------------------

export type ConsentBasis = 'CONSENT' | 'VERBAL_CONSENT' | 'NO_PERSONAL_DATA' | 'OFFICE_DEFAULT'
export type NoteType = 'NOTE' | 'FOLLOW_UP' | 'CALL'

export interface ComplaintStatus {
  code: string
  name: string
  nameMr: string | null
  order: number
  isOpen: boolean
  isFinal: boolean
}

export interface ComplaintsMeta {
  statuses: ComplaintStatus[]
  transitions: { from: string; to: string }[]
  sources: Option[]
  categories: (Option & { labelMr: string | null; departmentId: string; priorityId: string })[]
  consentOptions: { value: ConsentBasis; label: string }[]
  notice: { version: string | null; mr: string | null; en: string | null }
  processors: DataProcessor[]
}

export interface ComplaintSummary {
  id: number
  ticketNo: string
  receivedAt: string
  dueAt: string | null
  status: string
  statusName: string
  isOpen: boolean
  isOverdue: boolean
  priority: string
  priorityName: string
  priorityLevel: number
  category: string
  categoryName: string
  department: string
  departmentName: string
  geo: string | null
  placeName: string | null
  placeNameMr: string | null
  ward: string | null
  wardName: string | null
  source: string
  citizenName: string | null
  citizenMobileMasked: string | null
  summary: string
  assignedUser: string | null
  assignedUserName: string | null
  assignedCadre: string | null
  assignedCadreName: string | null
  updatedAt: string
}

export interface TimelineEvent {
  id: number
  type:
    | 'CREATED'
    | 'STATUS_CHANGE'
    | 'ASSIGNED'
    | 'NOTE'
    | 'FOLLOW_UP'
    | 'CALL'
    | 'IMPORTED'
    | 'UPDATED'
    | 'ATTACHMENT'
  fromStatus: string | null
  toStatus: string | null
  fromStatusName: string | null
  toStatusName: string | null
  note: string | null
  createdBy: string | null
  createdByName: string | null
  createdAt: string
}

export interface Attachment {
  id: number
  fileName: string
  contentType: string
  sizeBytes: number
  uploadedAt: string
}

export interface ComplaintDetail extends ComplaintSummary {
  /** Mobile or address on record; both are hidden (mobile masked, address null) until revealed */
  hasContact: boolean
  description: string
  descriptionClean: string | null
  citizenMobile: string | null
  citizenAddress: string | null
  locationText: string | null
  language: string | null
  deptReferenceNo: string | null
  consentBasis: ConsentBasis | null
  consentAt: string | null
  noticeVersion: string | null
  /** Status updates by SMS / WhatsApp: null = not asked */
  consentUpdates: boolean | null
  /** News from the MLA office: null = not asked */
  consentNewsletter: boolean | null
  resolvedAt: string | null
  closedAt: string | null
  resolutionRemarks: string | null
  createdAt: string
  sourceName: string
  timeline: TimelineEvent[]
  attachments: Attachment[]
  nextStatuses: { code: string; name: string; isOpen: boolean }[]
}

export interface ComplaintInput {
  categoryId: string
  departmentId?: string | null
  priorityId?: string | null
  geoId: string
  locationText?: string | null
  /** Defaults to walk-in */
  sourceChannel?: string
  languageCode?: string | null
  citizenName?: string | null
  citizenMobile?: string | null
  citizenAddress?: string | null
  description: string
  /** Local India time, YYYY-MM-DDTHH:mm */
  receivedAt?: string | null
  /** Consent to handle the complaint: needed when a name, mobile or address is recorded */
  consentBasis?: ConsentBasis | null
  /** Separate, optional opt-ins */
  consentUpdates?: boolean | null
  consentNewsletter?: boolean | null
  /** The AI triage suggestion used on the form, so its outcome is recorded */
  aiSuggestionId?: number | null
  assignedUser?: string | null
  assignedCadre?: string | null
  deptReferenceNo?: string | null
  /** Save even when an open complaint already exists for this mobile and category */
  force?: boolean
}

export type ComplaintPatch = Partial<
  Omit<ComplaintInput, 'consentBasis' | 'force' | 'aiSuggestionId'>
>

/** A company that processes citizens' data for the office (shown with the notice) */
export interface DataProcessor {
  name: string
  purpose: string
  location: string
  dataShared: string
}

export interface ComplaintListParams {
  page: number
  pageSize: number
  sort: string
  search?: string
  /** status, priority, category, department, ward, geo, source, assignedUser, assignedCadre */
  filters?: Record<string, string>
  open?: boolean
  overdue?: boolean
  /** YYYY-MM-DD */
  from?: string
  to?: string
  /** YYYY-MM-DD: only Resolved or Closed complaints resolved in this range */
  resolvedFrom?: string
  resolvedTo?: string
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

const toQuery = ({ filters = {}, ...params }: ComplaintListParams) => ({
  ...Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')),
  ...Object.fromEntries(
    Object.entries(filters)
      .filter(([, v]) => v)
      .map(([k, v]) => [`filter.${k}`, v]),
  ),
})

export const complaintsService = {
  meta: () => apiClient.get<ComplaintsMeta>('/complaints/meta'),
  list: (params: ComplaintListParams) =>
    apiClient.get<Paginated<ComplaintSummary>>('/complaints', toQuery(params)),
  get: (ticket: string) => apiClient.get<ComplaintDetail>(`/complaints/${ticket}`),
  create: (input: ComplaintInput) => apiClient.post<ComplaintDetail>('/complaints', input),
  update: (ticket: string, input: ComplaintPatch) =>
    apiClient.patch<ComplaintDetail>(`/complaints/${ticket}`, input),
  changeStatus: (ticket: string, toStatus: string, note?: string) =>
    apiClient.post<ComplaintDetail>(`/complaints/${ticket}/status`, { toStatus, note }),
  addEvent: (ticket: string, type: NoteType, note: string) =>
    apiClient.post<ComplaintDetail>(`/complaints/${ticket}/events`, { type, note }),
  /** Full mobile and address. Needs pii.reveal; the server records every call. */
  contact: (ticket: string) =>
    apiClient.get<{ name: string | null; mobile: string | null; address: string | null }>(
      `/complaints/${ticket}/contact`,
    ),
  upload: (ticket: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiClient.post<ComplaintDetail>(`/complaints/${ticket}/attachments`, form)
  },
}

/** Link that downloads an attachment (opened in a new tab) */
export const attachmentUrl = (ticket: string, id: number) =>
  `${env.VITE_API_BASE_URL}/complaints/${ticket}/attachments/${id}`

// ---------------------------------------------------------------------------
// Cache keys and hooks
// ---------------------------------------------------------------------------

export const complaintKeys = {
  all: ['complaints'] as const,
  meta: ['complaints', 'meta'] as const,
  list: (params: ComplaintListParams) => ['complaints', 'list', params] as const,
  detail: (ticket: string) => ['complaints', 'detail', ticket] as const,
}

export const useComplaintsMeta = () =>
  useQuery({ queryKey: complaintKeys.meta, queryFn: complaintsService.meta, staleTime: 5 * 60_000 })

export const useComplaints = (params: ComplaintListParams) =>
  useQuery({
    queryKey: complaintKeys.list(params),
    queryFn: () => complaintsService.list(params),
    placeholderData: keepPreviousData,
  })

export const useComplaint = (ticket: string | undefined) =>
  useQuery({
    queryKey: complaintKeys.detail(ticket ?? ''),
    queryFn: () => complaintsService.get(ticket!),
    enabled: Boolean(ticket),
  })

/** Every write returns the updated complaint; lists and the dashboard counts refresh too. */
export function useComplaintMutations() {
  const queryClient = useQueryClient()
  const onSuccess = (saved: ComplaintDetail) => {
    queryClient.setQueryData(complaintKeys.detail(saved.ticketNo), saved)
    void queryClient.invalidateQueries({ queryKey: ['complaints', 'list'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }
  return {
    create: useMutation({ mutationFn: complaintsService.create, onSuccess }),
    update: useMutation({
      mutationFn: ({ ticket, input }: { ticket: string; input: ComplaintPatch }) =>
        complaintsService.update(ticket, input),
      onSuccess,
    }),
    changeStatus: useMutation({
      mutationFn: ({
        ticket,
        toStatus,
        note,
      }: {
        ticket: string
        toStatus: string
        note?: string
      }) => complaintsService.changeStatus(ticket, toStatus, note),
      onSuccess,
    }),
    addEvent: useMutation({
      mutationFn: ({ ticket, type, note }: { ticket: string; type: NoteType; note: string }) =>
        complaintsService.addEvent(ticket, type, note),
      onSuccess,
    }),
    upload: useMutation({
      mutationFn: ({ ticket, file }: { ticket: string; file: File }) =>
        complaintsService.upload(ticket, file),
      onSuccess,
    }),
  }
}
