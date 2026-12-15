import { cn } from '@/lib/utils'

interface PageLoaderProps {
  label?: string
  className?: string
}

/** Suspense fallback for lazily loaded pages and dialogs: a quiet skeleton, announced to screen readers. */
export function PageLoader({ label = 'Loading…', className }: PageLoaderProps) {
  return (
    // <output> is a polite live region (implicit role="status")
    <output className={cn('flex flex-col gap-3 py-2', className)}>
      <span className="sr-only">{label}</span>
      <span className="block h-7 w-48 animate-pulse rounded-lg bg-muted" aria-hidden />
      <span className="block h-9 w-full animate-pulse rounded-lg bg-muted" aria-hidden />
      <span className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-card" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="block h-4 animate-pulse rounded bg-muted" />
        ))}
      </span>
    </output>
  )
}
