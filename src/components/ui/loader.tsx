import { useIsFetching, useIsMutating } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const spinnerSizes = { xs: 'size-3', sm: 'size-3.5', md: 'size-5', lg: 'size-8' } as const
type SpinnerSize = keyof typeof spinnerSizes

/** The spinning circle alone, e.g. inside a button. Decorative: say what is loading next to it. */
export function Spinner({ size = 'sm', className }: { size?: SpinnerSize; className?: string }) {
  return (
    <LoaderCircle
      className={cn(
        'shrink-0 animate-spin motion-reduce:animate-none',
        spinnerSizes[size],
        className,
      )}
      aria-hidden
    />
  )
}

interface LoaderProps {
  /** What is loading ("Loading the form…"); default "Loading…" in the user's language */
  label?: string
  /**
   * inline   spinner and label in the text flow (table cells, select placeholders, buttons)
   * block    centred in a padded area (a page or panel body while its data loads)
   * overlay  over its positioned parent, keeping what is already shown visible but dimmed
   */
  variant?: 'inline' | 'block' | 'overlay'
  size?: SpinnerSize
  className?: string
}

/** Loading state for API calls: one look everywhere, announced to screen readers. */
export function Loader({ label, variant = 'block', size, className }: LoaderProps) {
  const t = useT()
  const text = label ?? t('common.loading')
  if (variant === 'inline') {
    return (
      <span
        role="status"
        className={cn('inline-flex items-center gap-1.5 text-muted-foreground', className)}
      >
        <Spinner size={size ?? 'sm'} />
        {text}
      </span>
    )
  }
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground',
        variant === 'block' && 'py-10',
        variant === 'overlay' &&
          'absolute inset-0 z-10 rounded-[inherit] bg-card/60 backdrop-blur-[1px]',
        className,
      )}
    >
      <Spinner size={size ?? 'md'} className="text-primary" />
      <span>{text}</span>
    </div>
  )
}

/** Delay before the bar shows, so quick calls do not flash it */
const SHOW_AFTER_MS = 200

/**
 * Thin bar along the top of the app while an API call the user is waiting for is in progress: a save or
 * other change (any mutation), or data loading for the first time (a new page, filter or search). Background
 * refreshes of data already on screen (dashboard every minute, notifications) do not show it.
 */
export function GlobalLoadingBar() {
  const loading = useIsFetching({ predicate: (q) => q.state.dataUpdateCount === 0 })
  const saving = useIsMutating()
  const busy = loading + saving > 0
  const [waited, setWaited] = useState(false)

  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => setWaited(true), SHOW_AFTER_MS)
    return () => {
      clearTimeout(timer)
      setWaited(false)
    }
  }, [busy])

  if (!busy || !waited) return null
  return (
    <div
      role="progressbar"
      aria-label={saving ? 'Saving' : 'Loading'}
      className="fixed inset-x-0 top-0 z-[2000] h-0.5 overflow-hidden bg-primary/15"
    >
      <div className="h-full w-2/5 animate-progress bg-primary motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  )
}
