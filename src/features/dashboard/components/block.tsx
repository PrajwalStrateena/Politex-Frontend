import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface QueryLike {
  isPending: boolean
  isError: boolean
  error: Error | null
  refetch: () => unknown
}

interface BlockProps {
  title: string
  /** One short line under the title */
  helper?: string
  /** Top-right: a count, a toggle… */
  action?: ReactNode
  footer?: ReactNode
  query: QueryLike
  /** Placeholder shown while loading; give it the loaded block's height so nothing jumps */
  skeleton: ReactNode
  className?: string
  id?: string
  children: ReactNode
}

/**
 * One dashboard block: title, helper, body and footer. Loading, error (with Retry) and data are
 * handled per block, so one failing request never blanks the rest of the page.
 */
export function Block({
  title,
  helper,
  action,
  footer,
  query,
  skeleton,
  className,
  id,
  children,
}: BlockProps) {
  const titleId = useId()
  const t = useT()
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      aria-busy={query.isPending || undefined}
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-card',
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 id={titleId} className="text-sm font-semibold">
            {title}
          </h2>
          {helper && <p className="text-xs text-muted-foreground">{helper}</p>}
        </div>
        {action}
      </header>
      <div className="min-h-0 flex-1">
        {query.isPending ? (
          <div aria-hidden>{skeleton}</div>
        ) : query.isError ? (
          <BlockError
            message={query.error?.message}
            onRetry={() => void query.refetch()}
            retry={t('common.retry')}
            fallback={t('common.couldNotLoad')}
          />
        ) : (
          children
        )}
      </div>
      {footer && !query.isPending && !query.isError && (
        <footer className="border-t px-4 py-2.5 text-sm">{footer}</footer>
      )}
    </section>
  )
}

function BlockError({
  message,
  onRetry,
  retry,
  fallback,
}: {
  message?: string
  onRetry: () => void
  retry: string
  fallback: string
}) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm">
      <AlertTriangle className="size-4 shrink-0 text-critical" aria-hidden />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{fallback}</span>{' '}
        {message && <span className="text-muted-foreground">{message}</span>}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-3.5" aria-hidden /> {retry}
      </Button>
    </div>
  )
}

/** Grey bars standing in for text while a block loads */
export function SkeletonRows({ rows, height = 'h-11' }: { rows: number; height?: string }) {
  return (
    <ul className="flex flex-col divide-y">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className={cn('flex items-center gap-3 px-4', height)}>
          <span className="h-3 w-16 animate-pulse rounded bg-muted" />
          <span className="h-3 flex-1 animate-pulse rounded bg-muted" />
          <span className="h-3 w-12 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  )
}
