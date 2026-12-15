import {
  MRT_ShowHideColumnsButton,
  MRT_ToggleDensePaddingButton,
  type MRT_TableInstance,
} from 'material-react-table'
import { Download, Search, X } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { DataGridFilters } from './data-grid-filters'
import { DataGridViews } from './data-grid-views'
import type { GridColumn, GridQuery, GridRow, SavedView, ViewStore } from './types'

const SEARCH_DEBOUNCE_MS = 300

interface DataGridToolbarProps<T extends GridRow> {
  table: MRT_TableInstance<T>
  gridId: string
  columns: GridColumn<T>[]
  query: GridQuery
  onSearch: (search: string) => void
  onFiltersChange: (filters: GridQuery['filters']) => void
  viewStore?: ViewStore
  captureView: () => Omit<SavedView, 'id' | 'name' | 'createdAt'>
  onApplyView: (view: SavedView) => void
  onExport?: () => void
  exporting: boolean
  /** Card layout: hide table-only controls */
  compact: boolean
  actions?: ReactNode
}

export function DataGridToolbar<T extends GridRow>({
  table,
  gridId,
  columns,
  query,
  onSearch,
  onFiltersChange,
  viewStore,
  captureView,
  onApplyView,
  onExport,
  exporting,
  compact,
  actions,
}: DataGridToolbarProps<T>) {
  const { t } = useTranslation('grid')
  const searchId = useId()

  // Local input so typing stays responsive; commits to the URL after a pause
  const [input, setInput] = useState(query.search)
  const [committed, setCommitted] = useState(query.search)
  if (query.search !== committed) {
    // URL changed from outside (Back, saved view): show it
    setCommitted(query.search)
    setInput(query.search)
  }

  useEffect(() => {
    if (input === query.search) return
    const timer = setTimeout(() => onSearch(input), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [input, query.search, onSearch])

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <label htmlFor={searchId} className="sr-only">
          {t('search')}
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          id={searchId}
          type="search"
          value={input}
          placeholder={t('searchPlaceholder')}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSearch(input)
          }}
          className="h-8 w-full rounded-md border bg-card pr-8 pl-8 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/50 [&::-webkit-search-cancel-button]:hidden"
        />
        {input && (
          <button
            type="button"
            aria-label={t('clearSearch')}
            onClick={() => {
              setInput('')
              onSearch('')
            }}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            <X className="size-3" aria-hidden />
          </button>
        )}
      </div>

      <DataGridFilters columns={columns} filters={query.filters} onChange={onFiltersChange} />

      <div className="ml-auto flex flex-wrap items-center gap-1">
        {viewStore && (
          <DataGridViews
            gridId={gridId}
            store={viewStore}
            capture={captureView}
            onApply={onApplyView}
          />
        )}
        <MRT_ShowHideColumnsButton table={table} size="small" />
        {!compact && <MRT_ToggleDensePaddingButton table={table} size="small" />}
        {onExport && (
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs"
            onClick={onExport}
            disabled={exporting}
          >
            <Download className="size-3.5" aria-hidden />
            {exporting ? t('exporting') : t('export')}
          </Button>
        )}
        {actions}
      </div>
    </div>
  )
}
