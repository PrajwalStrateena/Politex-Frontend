import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/audit.py and privacy.py
// ---------------------------------------------------------------------------

export interface AuditEntry {
  id: number
  at: string
  action: string
  table: string
  key: string
  note: string | null
  userCode: string | null
  userName: string | null
  ip: string | null
}

export interface AuditParams {
  action?: string
  table?: string
  user_code?: string
  key?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export interface PrivacySettings {
  /** Days after closing when citizen details are removed; null = retention off */
  retentionClosedDays: number | null
  contactName: string | null
  contactPhone: string | null
  contactEmail: string | null
}

export interface PrivacyContact {
  name: string | null
  phone: string | null
  email: string | null
}

export interface EraseTarget {
  ticket?: string
  mobile?: string
}

export interface EraseCandidate {
  ticketNo: string
  receivedAt: string
  statusName: string
  categoryName: string
  placeName: string | null
  anonymisedAt: string | null
}

export type ContractStatus = 'SIGNED' | 'PENDING' | 'NOT_NEEDED'

/** A company that processes citizens' data for the office (Politex-Backend app/services/processors.py) */
export interface Processor {
  name: string
  purpose: string
  location: string
  dataShared: string
  contract: ContractStatus
  /** YYYY-MM-DD */
  signedOn: string | null
  notes: string | null
  /** An AI provider from the server settings: name, purpose and place come from there */
  automatic?: boolean
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const auditService = {
  list: (params: AuditParams) => apiClient.get<Paginated<AuditEntry>>('/audit', clean(params)),
  options: () => apiClient.get<{ actions: string[]; tables: string[] }>('/audit/options'),
  /** Records a CSV download made in the browser */
  recordExport: (what: string, rows: number, filters?: string) =>
    apiClient.post<void>('/audit/export', { what, rows, filters }),
}

export const privacyService = {
  contact: () => apiClient.get<PrivacyContact>('/privacy/contact'),
  settings: () => apiClient.get<PrivacySettings>('/privacy/settings'),
  saveSettings: (s: PrivacySettings) => apiClient.put<PrivacySettings>('/privacy/settings', s),
  erasePreview: (t: EraseTarget) =>
    apiClient.get<{ items: EraseCandidate[] }>('/privacy/erase/preview', clean(t)),
  erase: (t: EraseTarget & { reason: string }) =>
    apiClient.post<{ erased: number; tickets: string[] }>('/privacy/erase', t),
  runRetention: () =>
    apiClient.post<{ days: number | null; anonymised: number }>('/privacy/retention/run'),
  processors: () => apiClient.get<Processor[]>('/privacy/processors'),
  saveProcessors: (items: Omit<Processor, 'automatic'>[]) =>
    apiClient.put<Processor[]>('/privacy/processors', { items }),
}

export const privacyKeys = {
  audit: (p: AuditParams) => ['audit', 'list', p] as const,
  auditOptions: ['audit', 'options'] as const,
  settings: ['privacy', 'settings'] as const,
  contact: ['privacy', 'contact'] as const,
}

// `enabled` is false for roles that may not read these, so no refused call lands in the audit log
export const useAuditLog = (params: AuditParams, enabled = true) =>
  useQuery({
    queryKey: privacyKeys.audit(params),
    queryFn: () => auditService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })

export const useAuditOptions = (enabled = true) =>
  useQuery({ queryKey: privacyKeys.auditOptions, queryFn: auditService.options, enabled })

export const usePrivacySettings = (enabled = true) =>
  useQuery({ queryKey: privacyKeys.settings, queryFn: privacyService.settings, enabled })

export const usePrivacyContact = () =>
  useQuery({
    queryKey: privacyKeys.contact,
    queryFn: privacyService.contact,
    staleTime: 5 * 60_000,
  })

export function usePrivacyMutations() {
  const queryClient = useQueryClient()
  return {
    save: useMutation({
      mutationFn: privacyService.saveSettings,
      onSuccess: (saved) => {
        queryClient.setQueryData(privacyKeys.settings, saved)
        void queryClient.invalidateQueries({ queryKey: privacyKeys.contact })
      },
    }),
    erase: useMutation({
      mutationFn: privacyService.erase,
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['complaints'] }),
    }),
    runRetention: useMutation({ mutationFn: privacyService.runRetention }),
    saveProcessors: useMutation({
      mutationFn: privacyService.saveProcessors,
      onSuccess: (saved) => queryClient.setQueryData(['privacy', 'processors'], saved),
    }),
  }
}

export const useProcessors = (enabled = true) =>
  useQuery({ queryKey: ['privacy', 'processors'], queryFn: privacyService.processors, enabled })
