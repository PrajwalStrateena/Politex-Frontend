import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like the REST API; replace with OpenAPI-generated types later
// ---------------------------------------------------------------------------

/** A name in English plus the local scripts */
export interface LocalName {
  en: string
  hi?: string
  mr?: string
}

/** Fields every master record has. `id` is the record's code. */
export interface MasterRecord {
  id: string
  code: string
  active: boolean
  /** How many other records reference this one — delete is only allowed at 0 */
  usageCount: number
  updatedAt: string
  [field: string]: unknown
}

export type GeoLevel =
  'constituency' | 'tehsil' | 'zp_group' | 'ps_gan' | 'gp' | 'village' | 'ulb' | 'prabhag' | 'booth'

/** Which level may sit under which. Rural: tehsil or ZP gat > … > village > booth. Urban: council > prabhag > booth. */
export const GEO_LEVELS: Record<GeoLevel, { label: string; children: GeoLevel[] }> = {
  constituency: { label: 'Assembly constituency', children: ['tehsil', 'zp_group', 'ulb'] },
  tehsil: { label: 'Tehsil', children: ['gp', 'village'] },
  zp_group: { label: 'ZP gat', children: ['ps_gan'] },
  ps_gan: { label: 'PS gan', children: ['gp'] },
  gp: { label: 'Gram Panchayat', children: ['village'] },
  village: { label: 'Village', children: ['booth'] },
  ulb: { label: 'Municipal Council', children: ['prabhag'] },
  prabhag: { label: 'Prabhag', children: ['booth'] },
  booth: { label: 'Polling booth', children: [] },
}

export const PERMISSIONS = [
  'masters.manage',
  'users.manage',
  'grievances.view',
  'grievances.assign',
  'grievances.close',
  'cadre.manage',
  'reports.view',
  'pii.reveal',
]

export interface GeoNode extends MasterRecord {
  name: LocalName
  level: GeoLevel
  parentId: string | null
  lgdCode?: string
  censusCode?: string
  ecCode?: string
  /** Booths: electors on the roll. Other levels: total of the booths below. */
  voterCount?: number
  childCount: number
}

export interface ListParams {
  /** 0-based */
  page: number
  pageSize: number
  /** Field path, '-' prefix for descending: 'name.en', '-updatedAt' */
  sort?: string
  search?: string
  /** Exact-match filters, e.g. { departmentId: 'DEP-WATER', active: 'true' } */
  filters?: Record<string, string>
}

export interface Option {
  value: string
  label: string
}

export interface ImportResult {
  created: number
  updated: number
  failed: { line: number; reason: string }[]
}

export type MasterInput = Record<string, unknown>

/** Every call the Masters screens make. Writes answer 501 until the backend supports editing. */
export interface MastersService {
  list: (key: string, params: ListParams) => Promise<Paginated<MasterRecord>>
  get: (key: string, id: string) => Promise<MasterRecord>
  create: (key: string, input: MasterInput) => Promise<MasterRecord>
  update: (key: string, id: string, input: MasterInput) => Promise<MasterRecord>
  deactivate: (key: string, id: string) => Promise<MasterRecord>
  activate: (key: string, id: string) => Promise<MasterRecord>
  /** Rejects with 409 IN_USE when other records reference it */
  remove: (key: string, id: string) => Promise<void>
  /** Upserts by code; rows carry their CSV line number for error reporting */
  importCsv: (key: string, rows: { line: number; data: MasterInput }[]) => Promise<ImportResult>
  /** Active records as select options (async-select, filters) */
  options: (key: string, params?: { filters?: Record<string, string> }) => Promise<Option[]>
  geoChildren: (parentId: string | null) => Promise<GeoNode[]>
  geoPath: (id: string) => Promise<GeoNode[]>
  geoSearch: (query: string) => Promise<(GeoNode & { path: string })[]>
  geoMove: (id: string, parentId: string) => Promise<GeoNode>
}

// ---------------------------------------------------------------------------
// REST client (Politex-Backend: app/api/routes/masters.py)
// ---------------------------------------------------------------------------

const toQuery = ({ filters = {}, ...params }: Partial<ListParams>) => ({
  ...params,
  ...Object.fromEntries(Object.entries(filters).map(([k, v]) => [`filter.${k}`, v])),
})

export const mastersService: MastersService = {
  list: (key, params) => apiClient.get(`/masters/${key}`, toQuery(params)),
  get: (key, id) => apiClient.get(`/masters/${key}/${id}`),
  create: (key, input) => apiClient.post(`/masters/${key}`, input),
  update: (key, id, input) => apiClient.put(`/masters/${key}/${id}`, input),
  deactivate: (key, id) => apiClient.post(`/masters/${key}/${id}/deactivate`),
  activate: (key, id) => apiClient.post(`/masters/${key}/${id}/activate`),
  remove: (key, id) => apiClient.delete(`/masters/${key}/${id}`),
  importCsv: (key, rows) => apiClient.post(`/masters/${key}/import`, { rows }),
  options: (key, params = {}) => apiClient.get(`/masters/${key}/options`, toQuery(params)),
  geoChildren: (parentId) => apiClient.get(`/masters/geography/${parentId ?? 'root'}/children`),
  geoPath: (id) => apiClient.get(`/masters/geography/${id}/path`),
  geoSearch: (query) => apiClient.get('/masters/geography/search', { q: query }),
  geoMove: (id, parentId) => apiClient.post(`/masters/geography/${id}/move`, { parentId }),
}

// ---------------------------------------------------------------------------
// Cache keys and React Query hooks
// ---------------------------------------------------------------------------

export const masterKeys = {
  all: ['masters'] as const,
  list: (key: string, params: ListParams) => ['masters', key, 'list', params] as const,
  options: (key: string, filters?: Record<string, string>) =>
    ['masters', key, 'options', filters ?? {}] as const,
  geoChildren: (parentId: string | null) => ['masters', 'geography', 'children', parentId] as const,
  geoPath: (id: string) => ['masters', 'geography', 'path', id] as const,
  geoSearch: (query: string) => ['masters', 'geography', 'search', query] as const,
}

export const useMasterList = (key: string, params: ListParams) =>
  useQuery({
    queryKey: masterKeys.list(key, params),
    queryFn: () => mastersService.list(key, params),
    placeholderData: keepPreviousData,
  })

export const useMasterOptions = (key: string, filters?: Record<string, string>, enabled = true) =>
  useQuery({
    queryKey: masterKeys.options(key, filters),
    queryFn: () => mastersService.options(key, { filters }),
    enabled,
  })

export const useGeoChildren = (parentId: string | null, enabled = true) =>
  useQuery({
    queryKey: masterKeys.geoChildren(parentId),
    queryFn: () => mastersService.geoChildren(parentId),
    enabled,
  })

export const useGeoPath = (id: string | null) =>
  useQuery({
    queryKey: masterKeys.geoPath(id ?? ''),
    queryFn: () => mastersService.geoPath(id!),
    enabled: Boolean(id),
  })

export const useGeoSearch = (query: string) =>
  useQuery({
    queryKey: masterKeys.geoSearch(query),
    queryFn: () => mastersService.geoSearch(query),
    enabled: query.trim().length >= 2,
  })

/** Create / update / activate / deactivate / delete / import / move for one master. */
export function useMasterMutations(key: string) {
  const queryClient = useQueryClient()
  // Names, counts and usage show up across masters, so refresh them all
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: masterKeys.all })

  return {
    create: useMutation({
      mutationFn: (input: MasterInput) => mastersService.create(key, input),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: MasterInput }) =>
        mastersService.update(key, id, input),
      onSuccess,
    }),
    setActive: useMutation({
      mutationFn: ({ ids, active }: { ids: string[]; active: boolean }) =>
        Promise.all(
          ids.map((id) =>
            active ? mastersService.activate(key, id) : mastersService.deactivate(key, id),
          ),
        ),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (id: string) => mastersService.remove(key, id), onSuccess }),
    importCsv: useMutation({
      mutationFn: (rows: { line: number; data: MasterInput }[]) =>
        mastersService.importCsv(key, rows),
      onSuccess,
    }),
    move: useMutation({
      mutationFn: ({ id, parentId }: { id: string; parentId: string }) =>
        mastersService.geoMove(id, parentId),
      onSuccess,
    }),
  }
}

/** Every row matching `params` (all pages, fetched in chunks) — for CSV export */
export async function fetchAllMasterRows(key: string, params: ListParams) {
  const rows: MasterRecord[] = []
  for (let page = 0; ; page++) {
    const result = await mastersService.list(key, { ...params, page, pageSize: 500 })
    rows.push(...result.items)
    if (result.items.length === 0 || rows.length >= result.total) return rows
  }
}
