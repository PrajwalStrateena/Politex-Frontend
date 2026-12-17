import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'

const DASHBOARD_ROOTS = new Set(['dashboard', 'alerts'])

/** When the dashboard's data last arrived (newest of its queries), for "Updated 10:42". */
export function useLastUpdated(): number {
  const cache = useQueryClient().getQueryCache()
  const subscribe = useCallback((onChange: () => void) => cache.subscribe(onChange), [cache])
  const read = useCallback(
    () =>
      Math.max(
        0,
        ...cache
          .getAll()
          .filter((q) => DASHBOARD_ROOTS.has(String(q.queryKey[0])))
          .map((q) => q.state.dataUpdatedAt),
      ),
    [cache],
  )
  return useSyncExternalStore(subscribe, read)
}
