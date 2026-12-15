import type { GridQuery, GridSort } from './types'

/**
 * GridQuery <-> URL search params. Pure functions so they can be unit-tested
 * and reused (e.g. to build a shareable link).
 *
 * Layout for grid id "villages":
 *   villages.q=pune  villages.sort=name,-code  villages.page=2 (1-based)
 *   villages.size=50  villages.f.status=active (repeat the key for any-of)
 *
 * With no grid keys in the URL the defaults apply. Once any key is present the
 * URL is the whole truth: sort and filters are always written when set, and
 * `sort=none` records an explicitly cleared default sort. Page, size and search
 * are omitted when they're at their defaults to keep links short.
 */

export const PAGE_SIZES = [10, 25, 50, 100] as const

export const DEFAULT_GRID_QUERY: GridQuery = {
  page: 0,
  pageSize: 25,
  sort: [],
  search: '',
  filters: {},
}

const SORT_ID = /^[\w.]+$/

export function parseSort(raw: string | null): GridSort[] | undefined {
  if (!raw) return undefined
  if (raw === 'none') return []
  const sort = raw
    .split(',')
    .map((part) =>
      part.startsWith('-') ? { id: part.slice(1), desc: true } : { id: part, desc: false },
    )
    .filter((s) => SORT_ID.test(s.id))
  return sort.length ? sort : undefined
}

export function formatSort(sort: GridSort[]) {
  return sort.map((s) => (s.desc ? `-${s.id}` : s.id)).join(',')
}

export function parseGridQuery(
  params: URLSearchParams,
  id: string,
  defaults: GridQuery = DEFAULT_GRID_QUERY,
): GridQuery {
  const prefix = `${id}.`
  if (![...params.keys()].some((name) => name.startsWith(prefix))) return defaults

  const key = (name: string) => `${prefix}${name}`
  const page = Number(params.get(key('page')))
  const size = Number(params.get(key('size')))
  const filterPrefix = key('f.')

  const filters: GridQuery['filters'] = {}
  for (const name of new Set(params.keys())) {
    if (!name.startsWith(filterPrefix)) continue
    const field = name.slice(filterPrefix.length)
    const values = params.getAll(name).filter(Boolean)
    if (!SORT_ID.test(field) || values.length === 0) continue
    filters[field] = values.length > 1 ? values : values[0]!
  }

  return {
    page: Number.isInteger(page) && page >= 1 ? page - 1 : 0,
    pageSize: (PAGE_SIZES as readonly number[]).includes(size) ? size : defaults.pageSize,
    sort: parseSort(params.get(key('sort'))) ?? [],
    search: params.get(key('q')) ?? '',
    filters,
  }
}

/** Returns a copy of `params` with this grid's keys replaced by `query`. Other params are kept. */
export function writeGridQuery(
  params: URLSearchParams,
  id: string,
  query: GridQuery,
  defaults: GridQuery = DEFAULT_GRID_QUERY,
): URLSearchParams {
  const next = new URLSearchParams()
  for (const [name, value] of params) {
    if (!name.startsWith(`${id}.`)) next.append(name, value)
  }
  const key = (name: string) => `${id}.${name}`

  const before = [...next.keys()].length

  if (query.search.trim()) next.set(key('q'), query.search)
  if (query.sort.length) next.set(key('sort'), formatSort(query.sort))
  else if (defaults.sort.length) next.set(key('sort'), 'none')
  if (query.page !== 0) next.set(key('page'), String(query.page + 1))
  if (query.pageSize !== defaults.pageSize) next.set(key('size'), String(query.pageSize))
  for (const [field, value] of Object.entries(query.filters)) {
    for (const v of Array.isArray(value) ? value : [value]) {
      if (v !== '') next.append(key(`f.${field}`), v)
    }
  }
  // Default filters were cleared and nothing else is set: leave a marker so the defaults don't return
  if ([...next.keys()].length === before && countActiveFilters(defaults.filters) > 0) {
    next.set(key('sort'), 'none')
  }
  return next
}

export function countActiveFilters(filters: GridQuery['filters']) {
  return Object.values(filters).filter((v) => (Array.isArray(v) ? v.length > 0 : v !== '')).length
}
