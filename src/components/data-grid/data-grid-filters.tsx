import Popover from '@mui/material/Popover'
import { ListFilter, X } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { columnHeader, columnId } from './column-utils'
import { countActiveFilters } from './grid-query'
import type { GridColumn, GridFilter, GridQuery, GridRow } from './types'

const controlClass =
  'h-8 w-full rounded-md border bg-card px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/50'

interface DataGridFiltersProps<T extends GridRow> {
  columns: GridColumn<T>[]
  filters: GridQuery['filters']
  onChange: (filters: GridQuery['filters']) => void
}

function optionLabel(filter: GridFilter, value: string, yes: string, no: string) {
  if (filter.type === 'boolean')
    return value === 'true' ? (filter.trueLabel ?? yes) : (filter.falseLabel ?? no)
  if (filter.type === 'select' || filter.type === 'multi-select')
    return filter.options.find((o) => o.value === value)?.label ?? value
  return value
}

/** "Filters" button + popover with one control per filterable column, plus removable chips. */
export function DataGridFilters<T extends GridRow>({
  columns,
  filters,
  onChange,
}: DataGridFiltersProps<T>) {
  const { t } = useTranslation(['grid', 'common'])
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const panelId = useId()
  const active = countActiveFilters(filters)
  const filterable = columns.filter((c) => c.filter)
  if (filterable.length === 0) return null

  const set = (field: string, value: string | string[] | undefined) => {
    const next = { ...filters }
    if (value === undefined || value === '' || (Array.isArray(value) && value.length === 0))
      delete next[field]
    else next[field] = value
    onChange(next)
  }

  const chips = filterable.flatMap((column) => {
    const id = columnId(column)
    const value = filters[id]
    if (!value || !column.filter) return []
    const values = Array.isArray(value) ? value : [value]
    const text = values
      .map((v) => optionLabel(column.filter!, v, t('common:yes'), t('common:no')))
      .join(', ')
    return [{ id, name: columnHeader(column), text }]
  })

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className={cn('h-8 px-2.5 text-xs', active > 0 && 'border-primary/40')}
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? panelId : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        <ListFilter className="size-3.5" aria-hidden />
        {active > 0 ? t('activeFilters', { count: active }) : t('filters')}
      </Button>

      {chips.map((chip) => (
        <span
          key={chip.id}
          className="inline-flex max-w-full items-center gap-1 rounded-full border bg-muted/60 py-0.5 pr-1 pl-2.5 text-[11px]"
        >
          <span className="truncate">
            <span className="text-muted-foreground">{chip.name}:</span> {chip.text}
          </span>
          <button
            type="button"
            aria-label={t('removeFilter', { name: chip.name })}
            onClick={() => set(chip.id, undefined)}
            className="rounded-full p-0.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}

      <Popover
        id={panelId}
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': t('filters'),
            className:
              'mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-xl border bg-card p-3 shadow-card',
          },
        }}
      >
        <div className="flex flex-col gap-3">
          {filterable.map((column) => (
            <FilterControl
              key={columnId(column)}
              column={column}
              value={filters[columnId(column)]}
              onChange={(value) => set(columnId(column), value)}
            />
          ))}
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              disabled={active === 0}
              onClick={() => onChange({})}
            >
              {t('clearFilters')}
            </Button>
            <Button size="sm" className="h-8 text-xs" onClick={() => setAnchor(null)}>
              {t('common:close')}
            </Button>
          </div>
        </div>
      </Popover>
    </>
  )
}

interface FilterControlProps<T extends GridRow> {
  column: GridColumn<T>
  value: string | string[] | undefined
  onChange: (value: string | string[] | undefined) => void
}

function FilterControl<T extends GridRow>({ column, value, onChange }: FilterControlProps<T>) {
  const { t } = useTranslation(['grid', 'common'])
  const id = useId()
  const filter = column.filter!
  const label = columnHeader(column)
  const single = Array.isArray(value) ? (value[0] ?? '') : (value ?? '')

  if (filter.type === 'multi-select') {
    const selected = new Set(Array.isArray(value) ? value : value ? [value] : [])
    return (
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[11px] font-medium text-muted-foreground">{label}</legend>
        <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
          {filter.options.map((option) => (
            <label key={option.value} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                className="size-3.5 accent-primary"
                checked={selected.has(option.value)}
                onChange={(e) => {
                  const next = new Set(selected)
                  if (e.target.checked) next.add(option.value)
                  else next.delete(option.value)
                  onChange([...next])
                }}
              />
              <span className="truncate">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[11px] font-medium text-muted-foreground">
        {label}
      </label>
      {filter.type === 'text' ? (
        <input
          id={id}
          className={controlClass}
          value={single}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <select
          id={id}
          className={controlClass}
          value={single}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{t('any')}</option>
          {filter.type === 'boolean' ? (
            <>
              <option value="true">{filter.trueLabel ?? t('common:yes')}</option>
              <option value="false">{filter.falseLabel ?? t('common:no')}</option>
            </>
          ) : (
            filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))
          )}
        </select>
      )}
    </div>
  )
}
