import { CircleAlert, Inbox, RotateCw, SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface GridEmptyStateProps {
  /** The current search/filters exclude everything (vs. truly no data) */
  filtered: boolean
  title?: string
  description?: string
  action?: ReactNode
  onClearFilters?: () => void
}

export function GridEmptyState({
  filtered,
  title,
  description,
  action,
  onClearFilters,
}: GridEmptyStateProps) {
  const { t } = useTranslation('grid')
  const Icon = filtered ? SearchX : Inbox

  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span className="rounded-xl bg-muted p-3 text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-semibold">
        {filtered ? t('empty.filteredTitle') : (title ?? t('empty.title'))}
      </p>
      <p className="max-w-sm text-xs text-muted-foreground">
        {filtered ? t('empty.filteredDescription') : (description ?? t('empty.description'))}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {filtered && onClearFilters ? (
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            {t('clearFilters')}
          </Button>
        ) : (
          action
        )}
      </div>
    </div>
  )
}

interface GridErrorStateProps {
  message?: string
  onRetry: () => void
  retrying?: boolean
}

export function GridErrorState({ message, onRetry, retrying = false }: GridErrorStateProps) {
  const { t } = useTranslation('grid')

  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span className="rounded-xl bg-critical/10 p-3 text-critical">
        <CircleAlert className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-semibold">{t('error.title')}</p>
      {message && <p className="max-w-sm text-xs break-words text-muted-foreground">{message}</p>}
      <Button variant="outline" size="sm" className="mt-2" onClick={onRetry} disabled={retrying}>
        <RotateCw className={cn('size-3.5', retrying && 'animate-spin')} aria-hidden />
        {t('error.retry')}
      </Button>
    </div>
  )
}

/** Card-layout loading placeholder (the table uses MRT's own skeleton cells) */
export function GridCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className="flex flex-col gap-2" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-card">
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  )
}
