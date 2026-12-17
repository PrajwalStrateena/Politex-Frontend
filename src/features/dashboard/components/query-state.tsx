import type { ReactNode } from 'react'
import { ApiError } from '@/api/apiClient'

interface QueryStateProps<T> {
  data: T | undefined
  isPending: boolean
  error: Error | null
  children: (data: T) => ReactNode
}

/** Loading and error text for a panel body, so each panel only renders its data. */
export function QueryState<T>({ data, isPending, error, children }: QueryStateProps<T>) {
  if (isPending) return <p className="p-4 text-xs text-muted-foreground">Loading…</p>
  if (error || data === undefined) {
    const message = error instanceof ApiError ? error.message : 'Could not load this panel.'
    return <p className="p-4 text-xs text-critical">{message}</p>
  }
  return <>{children(data)}</>
}
