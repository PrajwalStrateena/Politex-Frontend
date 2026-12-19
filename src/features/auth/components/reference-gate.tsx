import type { ReactNode } from 'react'
import { useReference } from '@/api/referenceApi'
import { Button } from '@/components/ui/button'

/** Loads the reference lists (geography levels, permissions, constituency) before the app draws any page. */
export function ReferenceGate({ children }: { children: ReactNode }) {
  const reference = useReference()
  if (reference.isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    )
  }
  if (reference.isError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm">{reference.error.message}</p>
        <Button variant="outline" size="sm" onClick={() => void reference.refetch()}>
          Try again
        </Button>
      </div>
    )
  }
  return children
}
