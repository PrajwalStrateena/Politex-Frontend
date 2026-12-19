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
  recordedBy: string | null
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
  const refresh = () => client.invalidateQueries({ queryKey: ['work-done', 'list'] })
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: WorkInput }) =>
        id ? workDoneService.update(id, body) : workDoneService.create(body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: workDoneService.remove, onSuccess: refresh }),
  }
}
