import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { parseGridQuery, writeGridQuery } from './grid-query'
import type { GridQuery } from './types'

export interface SetGridQueryOptions {
  /** Replace the history entry instead of pushing (used for search typing) */
  replace?: boolean
}

export type GridQueryUpdate = Partial<GridQuery> | ((current: GridQuery) => GridQuery)

/**
 * Grid state stored in URL search params so views are shareable and Back
 * steps through page / sort / filter changes. With `syncUrl: false` the same
 * API is backed by local state (for nested grids).
 */
export function useGridUrlState(id: string, defaults: GridQuery, { syncUrl = true } = {}) {
  const [params, setParams] = useSearchParams()
  const [localQuery, setLocalQuery] = useState(defaults)

  // Defaults come from props; keep the first value so inline objects don't cause churn
  const [initialDefaults] = useState(defaults)
  const paramsKey = params.toString()

  const urlQuery = useMemo(
    () => parseGridQuery(new URLSearchParams(paramsKey), id, initialDefaults),
    [paramsKey, id, initialDefaults],
  )
  const query = syncUrl ? urlQuery : localQuery

  const setQuery = useCallback(
    (update: GridQueryUpdate, options: SetGridQueryOptions = {}) => {
      const resolve = (current: GridQuery) =>
        typeof update === 'function' ? update(current) : { ...current, ...update }

      if (!syncUrl) {
        setLocalQuery(resolve)
        return
      }
      setParams(
        (prev) => {
          const current = parseGridQuery(prev, id, initialDefaults)
          return writeGridQuery(prev, id, resolve(current), initialDefaults)
        },
        { replace: options.replace ?? false },
      )
    },
    [id, setParams, syncUrl, initialDefaults],
  )

  return { query, setQuery }
}
