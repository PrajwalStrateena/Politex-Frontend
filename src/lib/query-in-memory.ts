/**
 * Server-style search / filter / sort / paginate over an in-memory array.
 * Used by mock API adapters and the grid styleguide so they behave like a
 * real list endpoint.
 */

export interface InMemoryQuery {
  /** 0-based */
  page: number
  pageSize: number
  sort: { id: string; desc: boolean }[]
  search: string
  /** Exact match; an array means "any of". 'true'/'false' match booleans. */
  filters: Record<string, string | string[]>
}

export interface InMemoryOptions<T> {
  /** Field paths the global search looks in (case-insensitive "contains"), e.g. 'name.en' */
  searchFields: string[] | ((row: T) => string[])
}

/** Read a possibly nested value: 'name.en' */
export function readPath(row: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value && typeof value === 'object') return (value as Record<string, unknown>)[key]
    return undefined
  }, row)
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

function compare(a: unknown, b: unknown) {
  if (a === b) return 0
  if (a === undefined || a === null || a === '') return 1
  if (b === undefined || b === null || b === '') return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return a ? -1 : 1
  return collator.compare(String(a), String(b))
}

function matchesFilter(value: unknown, wanted: string | string[]) {
  const options = Array.isArray(wanted) ? wanted : [wanted]
  if (options.length === 0) return true
  const values = Array.isArray(value) ? value.map(String) : [String(value)]
  return options.some((option) => values.includes(option))
}

export function queryInMemory<T>(
  rows: readonly T[],
  query: InMemoryQuery,
  options: InMemoryOptions<T>,
) {
  const needle = query.search.trim().toLocaleLowerCase()
  const searchValues =
    typeof options.searchFields === 'function'
      ? options.searchFields
      : (row: T) => (options.searchFields as string[]).map((f) => String(readPath(row, f) ?? ''))

  let result = rows.filter((row) => {
    if (needle && !searchValues(row).some((v) => v.toLocaleLowerCase().includes(needle)))
      return false
    return Object.entries(query.filters).every(([field, wanted]) =>
      matchesFilter(readPath(row, field), wanted),
    )
  })

  if (query.sort.length > 0) {
    result = [...result].sort((a, b) => {
      for (const { id, desc } of query.sort) {
        const diff = compare(readPath(a, id), readPath(b, id))
        if (diff !== 0) return desc ? -diff : diff
      }
      return 0
    })
  }

  const start = query.page * query.pageSize
  return { rows: result.slice(start, start + query.pageSize), total: result.length }
}
