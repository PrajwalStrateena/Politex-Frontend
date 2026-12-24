import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/super_data.py (dbo.vw_super_data)
// ---------------------------------------------------------------------------

export type SuperSource = 'COMPLAINT' | 'WORK' | 'EVENT'

export interface SuperRow {
  source: SuperSource
  /** Ticket number for a complaint, record id for work done, event id for an invitation */
  ref: string
  name: string
  /** Full number only for roles with pii.reveal; otherwise ******1234 */
  mobile: string | null
  place: string | null
  placeMr: string | null
  ward: string | null
  what: string
  whatMr: string | null
  details: string
  /** YYYY-MM-DD: the day it was resolved or done */
  doneOn: string
}

export interface SuperParams {
  page: number
  pageSize: number
  search?: string
  source?: string
  from?: string
  to?: string
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const superDataService = {
  list: (params: SuperParams) => apiClient.get<Paginated<SuperRow>>('/super-data', clean(params)),
}

export const useSuperData = (params: SuperParams) =>
  useQuery({
    queryKey: ['super-data', params],
    queryFn: () => superDataService.list(params),
    placeholderData: keepPreviousData,
  })
