import type { QueryKey } from '@tanstack/react-query'
import type {
  MRT_ColumnDef,
  MRT_ColumnPinningState,
  MRT_DensityState,
  MRT_RowData,
  MRT_VisibilityState,
} from 'material-react-table'
import type { ReactNode } from 'react'

export type GridRow = MRT_RowData

export interface GridSort {
  id: string
  desc: boolean
}

/** Everything the server needs to produce one page. Mirrored in the URL. */
export interface GridQuery {
  /** 0-based */
  page: number
  pageSize: number
  sort: GridSort[]
  search: string
  /** column id → value (or any-of values) */
  filters: Record<string, string | string[]>
}

export interface GridResult<T> {
  rows: T[]
  total: number
}

export interface GridOption {
  value: string
  label: string
}

export type GridFilter =
  | { type: 'text' }
  | { type: 'boolean'; trueLabel?: string; falseLabel?: string }
  | { type: 'select' | 'multi-select'; options: GridOption[] }

/** Where a column shows up in the stacked-card layout used under 768px */
export type CardRole = 'title' | 'subtitle' | 'badge' | 'meta' | 'hidden'

export type GridColumn<T extends GridRow> = MRT_ColumnDef<T> & {
  /** Render the value (used for table cells and cards). Prefer this over MRT's `Cell`. */
  renderValue?: (row: T) => ReactNode
  /** Plain value for CSV export; defaults to the accessor value */
  exportValue?: (row: T) => unknown
  /** Masked by default (e.g. mobile numbers); reveal needs `permissions.reveal` */
  sensitive?: boolean
  /** Shown in the Filters panel */
  filter?: GridFilter
  card?: CardRole
}

export interface RowAction<T> {
  key: string
  label: string
  icon?: ReactNode
  onClick: (row: T) => void
  destructive?: boolean
  disabled?: boolean
}

export interface BulkAction<T> {
  key: string
  label: string
  icon?: ReactNode
  onClick: (rows: T[]) => void | Promise<void>
  destructive?: boolean
}

export interface GridPermissions {
  export?: boolean
  /** Reveal masked (sensitive) values */
  reveal?: boolean
  /** Row selection; defaults to true when bulk actions exist */
  select?: boolean
}

export interface GridLayout {
  columnVisibility: MRT_VisibilityState
  columnPinning: MRT_ColumnPinningState
  density: MRT_DensityState
}

export interface SavedView {
  id: string
  name: string
  query: Pick<GridQuery, 'pageSize' | 'sort' | 'search' | 'filters'>
  layout: Partial<GridLayout>
  createdAt: string
}

/** Where saved views live. localStorage today; swap for an API-backed store later. */
export interface ViewStore {
  list: (gridId: string) => SavedView[]
  save: (gridId: string, view: SavedView) => void
  remove: (gridId: string, viewId: string) => void
}

export interface GridEmptyConfig {
  title?: string
  description?: string
  /** Call to action, e.g. an "Add village" button */
  action?: ReactNode
}

export interface DataGridProps<T extends GridRow> {
  /** Stable id: namespaces URL params and saved views (two grids can share a page) */
  id: string
  /** Accessible name of the grid region; also the default export file name */
  label: string
  columns: GridColumn<T>[]
  fetcher: (query: GridQuery) => Promise<GridResult<T>>
  queryKey: QueryKey
  rowId: (row: T) => string
  /** Accessible row name for checkboxes, cards and action menus (defaults to the id) */
  rowLabel?: (row: T) => string
  toolbarActions?: ReactNode
  rowActions?: (row: T) => RowAction<T>[]
  bulkActions?: BulkAction<T>[]
  onRowClick?: (row: T) => void
  /** true = localStorage; pass a ViewStore to persist elsewhere; false = off */
  savedViews?: boolean | ViewStore
  initialState?: Partial<GridQuery> &
    Partial<GridLayout> & { rowSelection?: Record<string, boolean> }
  permissions?: GridPermissions
  exportFileName?: string
  /** Mirror state in the URL (default). Turn off for nested grids, e.g. in a detail panel. */
  syncUrl?: boolean
  renderDetailPanel?: (row: T) => ReactNode
  empty?: GridEmptyConfig
}
