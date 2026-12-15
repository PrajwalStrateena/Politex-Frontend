import { X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { BulkAction } from './types'

interface DataGridBulkBarProps<T> {
  selectedRows: T[]
  actions: BulkAction<T>[]
  onClear: () => void
}

/** Appears while rows are selected: count, bulk actions and clear. */
export function DataGridBulkBar<T>({ selectedRows, actions, onClear }: DataGridBulkBarProps<T>) {
  const { t } = useTranslation('grid')
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (action: BulkAction<T>) => {
    setBusy(action.key)
    try {
      await action.onClick(selectedRows)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section
      aria-label={t('bulkActions')}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5"
    >
      <span className="text-xs font-semibold tabular-nums">
        {t('selected', { count: selectedRows.length })}
      </span>
      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        {actions.map((action) => (
          <Button
            key={action.key}
            size="sm"
            variant={action.destructive ? 'destructive' : 'outline'}
            className="h-7 px-2.5 text-xs"
            disabled={busy !== null}
            onClick={() => void run(action)}
          >
            {action.icon}
            {action.label}
          </Button>
        ))}
      </div>
      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onClear}>
        <X className="size-3.5" aria-hidden />
        {t('clearSelection')}
      </Button>
    </section>
  )
}
