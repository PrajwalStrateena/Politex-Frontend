import { readPath } from '@/lib/query-in-memory'
import type { GridColumn, GridRow } from './types'

/** Stable id of a column: explicit `id`, else `accessorKey` */
export function columnId<T extends GridRow>(column: GridColumn<T>): string {
  return column.id ?? String(column.accessorKey ?? '')
}

/** Header text for menus, cards and CSV (falls back to the id) */
export function columnHeader<T extends GridRow>(column: GridColumn<T>): string {
  return typeof column.header === 'string' && column.header ? column.header : columnId(column)
}

/** Raw accessor value of a column for a row */
export function columnValue<T extends GridRow>(column: GridColumn<T>, row: T): unknown {
  if (column.accessorFn) return column.accessorFn(row)
  if (column.accessorKey) return readPath(row, String(column.accessorKey))
  return undefined
}

/** Mask all but the last 4 characters: 98220 13210 → ••••••3210 */
export function maskValue(value: string) {
  const compact = value.replace(/\s+/g, '')
  if (compact.length <= 4) return '•'.repeat(compact.length)
  return `${'•'.repeat(Math.min(6, compact.length - 4))}${compact.slice(-4)}`
}
