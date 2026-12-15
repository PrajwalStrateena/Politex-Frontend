import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { MoreVertical } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { columnHeader, columnId } from './column-utils'
import type { GridColumn, GridRow, RowAction } from './types'

interface DataGridCardsProps<T extends GridRow> {
  rows: T[]
  /** Visible columns, in display order */
  columns: GridColumn<T>[]
  rowId: (row: T) => string
  rowLabel: (row: T) => string
  renderCell: (column: GridColumn<T>, row: T) => ReactNode
  selectable: boolean
  selection: Record<string, boolean>
  onToggleRow: (row: T) => void
  rowActions?: (row: T) => RowAction<T>[]
  onRowClick?: (row: T) => void
}

/** Under 768px each row becomes a stacked card: title, subtitle, badges, then label/value pairs. */
export function DataGridCards<T extends GridRow>({
  rows,
  columns,
  rowId,
  rowLabel,
  renderCell,
  selectable,
  selection,
  onToggleRow,
  rowActions,
  onRowClick,
}: DataGridCardsProps<T>) {
  const { t } = useTranslation('grid')
  const roleOf = (c: GridColumn<T>) => c.card ?? 'meta'
  const title = columns.find((c) => roleOf(c) === 'title') ?? columns[0]
  const subtitle = columns.find((c) => roleOf(c) === 'subtitle')
  const badges = columns.filter((c) => roleOf(c) === 'badge')
  const meta = columns.filter((c) => c !== title && c !== subtitle && roleOf(c) === 'meta')

  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => {
        const id = rowId(row)
        const label = rowLabel(row)
        const actions = rowActions?.(row) ?? []
        return (
          <li
            key={id}
            className={cn(
              'rounded-xl border bg-card p-3 shadow-card',
              selection[id] && 'border-primary/40 bg-primary/5',
            )}
          >
            <div className="flex items-start gap-2.5">
              {selectable && (
                <input
                  type="checkbox"
                  aria-label={t('selectRow', { name: label })}
                  checked={Boolean(selection[id])}
                  onChange={() => onToggleRow(row)}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
              )}
              <div className="min-w-0 flex-1">
                {onRowClick ? (
                  <button
                    type="button"
                    onClick={() => onRowClick(row)}
                    className="block max-w-full text-left text-sm font-semibold break-words hover:underline focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  >
                    {title ? renderCell(title, row) : label}
                  </button>
                ) : (
                  <p className="text-sm font-semibold break-words">
                    {title ? renderCell(title, row) : label}
                  </p>
                )}
                {subtitle && (
                  <p className="mt-0.5 text-xs break-words text-muted-foreground">
                    {renderCell(subtitle, row)}
                  </p>
                )}
                {badges.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {badges.map((c) => (
                      <span key={columnId(c)}>{renderCell(c, row)}</span>
                    ))}
                  </div>
                )}
              </div>
              {actions.length > 0 && <CardActions label={label} actions={actions} row={row} />}
            </div>
            {meta.length > 0 && (
              <dl className="mt-2.5 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1 border-t pt-2.5 text-xs">
                {meta.map((c) => (
                  <div key={columnId(c)} className="contents">
                    <dt className="text-muted-foreground">{columnHeader(c)}</dt>
                    <dd className="min-w-0 break-words">{renderCell(c, row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        )
      })}
    </ul>
  )
}

interface CardActionsProps<T> {
  label: string
  row: T
  actions: RowAction<T>[]
}

function CardActions<T>({ label, row, actions }: CardActionsProps<T>) {
  const { t } = useTranslation('grid')
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const menuId = useId()

  return (
    <>
      <button
        type="button"
        aria-label={t('rowActions', { name: label })}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? menuId : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        className="-mt-1 -mr-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
      >
        <MoreVertical className="size-4" aria-hidden />
      </button>
      <Menu id={menuId} anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {actions.map((action) => (
          <MenuItem
            key={action.key}
            disabled={action.disabled}
            className={cn('gap-2 text-xs', action.destructive && 'text-critical')}
            onClick={() => {
              setAnchor(null)
              action.onClick(row)
            }}
          >
            {action.icon}
            {action.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
