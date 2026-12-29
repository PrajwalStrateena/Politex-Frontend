import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/work_done.py
// ---------------------------------------------------------------------------

export interface WorkType {
  value: string
  label: string
  labelMr: string | null
}

export interface WorkRecord {
  id: number
  type: string
  typeName: string
  typeNameMr: string | null
  name: string
  /** Full number only for roles with pii.reveal; otherwise ******1234 */
  mobile: string | null
  geoId: string
  place: string
  placeMr: string | null
  ward: string | null
  description: string
  /** YYYY-MM-DD */
  date: string
  /** Scheme work this person benefited from, when recorded as part of one */
  groupId: number | null
  groupTitle: string | null
  recordedBy: string | null
}

/** One piece of work (usually a government scheme) that helped many people at once */
export interface SchemeWork {
  id: number
  type: string
  typeName: string
  typeNameMr: string | null
  title: string
  description: string
  geoId: string
  place: string
  placeMr: string | null
  /** YYYY-MM-DD */
  date: string
  recordedBy: string | null
  people: number
  withMobile: number
  villages: number
}

export interface Beneficiary {
  name: string
  /** Required by the API: each person helped is called from Super Data */
  mobile: string
  /** The person's village; the scheme's village when left out */
  geoId?: string
  note?: string
}

export interface SchemeWorkInput {
  type: string
  title: string
  description: string
  geoId: string
  date: string
  beneficiaries: Beneficiary[]
}

export interface WorkInput {
  type: string
  name: string
  mobile?: string
  geoId: string
  description: string
  date: string
}

export interface WorkParams {
  page: number
  pageSize: number
  search?: string
  type?: string
  /** Only the people of this scheme work */
  group?: number
  from?: string
  to?: string
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const workDoneService = {
  meta: () => apiClient.get<{ types: WorkType[] }>('/work-done/meta'),
  list: (params: WorkParams) => apiClient.get<Paginated<WorkRecord>>('/work-done', clean(params)),
  create: (body: WorkInput) => apiClient.post<{ id: number }>('/work-done', body),
  update: (id: number, body: WorkInput) => apiClient.put<{ id: number }>(`/work-done/${id}`, body),
  remove: (id: number) => apiClient.delete<void>(`/work-done/${id}`),
  schemes: () => apiClient.get<Paginated<SchemeWork>>('/work-done/schemes', { pageSize: 50 }),
  createScheme: (body: SchemeWorkInput) =>
    apiClient.post<{ id: number; people: number }>('/work-done/schemes', body),
  removeScheme: (id: number) => apiClient.delete<void>(`/work-done/schemes/${id}`),
}

export const useSchemeWork = () =>
  useQuery({ queryKey: ['work-done', 'schemes'], queryFn: workDoneService.schemes })

export function useSchemeMutations() {
  const client = useQueryClient()
  // The people of a scheme are Work done rows too: both lists reload
  const refresh = () => client.invalidateQueries({ queryKey: ['work-done'] })
  return {
    create: useMutation({ mutationFn: workDoneService.createScheme, onSuccess: refresh }),
    remove: useMutation({ mutationFn: workDoneService.removeScheme, onSuccess: refresh }),
  }
}

export const useWorkTypes = () =>
  useQuery({ queryKey: ['work-done', 'meta'], queryFn: workDoneService.meta, staleTime: Infinity })

export const useWorkDone = (params: WorkParams) =>
  useQuery({
    queryKey: ['work-done', 'list', params],
    queryFn: () => workDoneService.list(params),
    placeholderData: keepPreviousData,
  })

export function useWorkDoneMutations() {
  const client = useQueryClient()
  // A person of a scheme work changes its count too
  const refresh = () => client.invalidateQueries({ queryKey: ['work-done'] })
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: WorkInput }) =>
        id ? workDoneService.update(id, body) : workDoneService.create(body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: workDoneService.remove, onSuccess: refresh }),
  }
}
