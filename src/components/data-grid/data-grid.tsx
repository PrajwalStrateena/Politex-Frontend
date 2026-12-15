import useMediaQuery from '@mui/material/useMediaQuery'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  MaterialReactTable,
  MRT_ActionMenuItem,
  MRT_TablePagination,
  useMaterialReactTable,
  type MRT_ColumnDef,
  type MRT_ColumnPinningState,
  type MRT_DensityState,
  type MRT_PaginationState,
  type MRT_RowSelectionState,
  type MRT_SortingState,
  type MRT_Updater,
  type MRT_VisibilityState,
} from 'material-react-table'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MaskedCell } from './cells'
import { columnHeader, columnId, columnValue } from './column-utils'
import { DataGridBulkBar } from './data-grid-bulk-bar'
import { DataGridCards } from './data-grid-cards'
import { GridCardsSkeleton, GridEmptyState, GridErrorState } from './data-grid-states'
import { DataGridToolbar } from './data-grid-toolbar'
import { countActiveFilters, DEFAULT_GRID_QUERY, PAGE_SIZES } from './grid-query'
import { localViewStore } from './saved-views'
import type { DataGridProps, GridColumn, GridQuery, GridRow, SavedView } from './types'
import { useGridExport } from './use-grid-export'
import { useGridLocalization } from './use-grid-localization'
import { useGridUrlState } from './use-grid-url-state'

const MOBILE_QUERY = '(max-width: 767.98px)'
const DEFAULT_PINNING: MRT_ColumnPinningState = {
  left: ['mrt-row-select'],
  right: ['mrt-row-actions'],
}

const resolve = <S,>(updater: MRT_Updater<S>, current: S): S =>
  typeof updater === 'function' ? (updater as (old: S) => S)(current) : updater

/** Clicks on controls inside a row shouldn't count as "open this row" */
const isInteractive = (target: EventTarget) =>
  target instanceof Element &&
  Boolean(target.closest('button, a, input, select, textarea, label, [role="menuitem"]'))

function formatPlain(value: unknown, yes: string, no: string): ReactNode {
  if (value === null || value === undefined || value === '')
    return <span className="text-muted-foreground">—</span>
  if (typeof value === 'boolean') return value ? yes : no
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

/**
 * Server-driven data grid on Material React Table: pagination, sorting, search
 * and filters run on the server (via `fetcher`) and live in the URL. Adds
 * saved views, CSV export of all matching rows, bulk actions, masked columns
 * and a stacked-card layout under 768px.
 */
export function DataGrid<T extends GridRow>({
  id,
  label,
  columns,
  fetcher,
  queryKey,
  rowId,
  rowLabel = rowId,
  toolbarActions,
  rowActions,
  bulkActions = [],
  onRowClick,
  savedViews = true,
  initialState,
  permissions = {},
  exportFileName,
  syncUrl = true,
  renderDetailPanel,
  empty,
}: DataGridProps<T>) {
  const { t } = useTranslation(['grid', 'common'])
  const compact = useMediaQuery(MOBILE_QUERY, { noSsr: true })
  const localization = useGridLocalization()

  const [defaults] = useState<GridQuery>(() => ({
    page: initialState?.page ?? DEFAULT_GRID_QUERY.page,
    pageSize: initialState?.pageSize ?? DEFAULT_GRID_QUERY.pageSize,
    sort: initialState?.sort ?? DEFAULT_GRID_QUERY.sort,
    search: initialState?.search ?? DEFAULT_GRID_QUERY.search,
    filters: initialState?.filters ?? DEFAULT_GRID_QUERY.filters,
  }))
  const { query, setQuery } = useGridUrlState(id, defaults, { syncUrl })

  const result = useQuery({
    queryKey: [...queryKey, query],
    queryFn: () => fetcher(query),
    placeholderData: keepPreviousData,
  })
  const rows = useMemo(
    () => (result.isError ? [] : (result.data?.rows ?? [])),
    [result.isError, result.data],
  )
  const total = result.isError ? 0 : (result.data?.total ?? 0)

  // Layout (not in the URL; saved views capture it)
  const [density, setDensity] = useState<MRT_DensityState>(initialState?.density ?? 'compact')
  const [columnVisibility, setColumnVisibility] = useState<MRT_VisibilityState>(
    initialState?.columnVisibility ?? {},
  )
  const [columnPinning, setColumnPinning] = useState<MRT_ColumnPinningState>(
    initialState?.columnPinning ?? DEFAULT_PINNING,
  )
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>(
    initialState?.rowSelection ?? {},
  )

  // Rows selected on other pages, kept so bulk actions receive full objects
  const [offPageSelected, setOffPageSelected] = useState(() => new Map<string, T>())
  const selectedRows = useMemo(() => {
    const known = new Map(offPageSelected)
    for (const row of rows) known.set(rowId(row), row)
    return Object.keys(rowSelection)
      .filter((key) => rowSelection[key])
      .flatMap((key) => {
        const row = known.get(key)
        return row ? [row] : []
      })
  }, [offPageSelected, rows, rowSelection, rowId])

  const updateSelection = (next: MRT_RowSelectionState) => {
    setRowSelection(next)
    setOffPageSelected(
      new Map(
        selectedRows.concat(rows).flatMap((row) => {
          const key = rowId(row)
          return next[key] ? [[key, row] as const] : []
        }),
      ),
    )
  }

  const selectable = permissions.select ?? bulkActions.length > 0
  const canReveal = permissions.reveal ?? false
  const canExport = permissions.export ?? true
  const viewStore = savedViews === true ? localViewStore : savedViews || undefined
  const hasCriteria = query.search.trim() !== '' || countActiveFilters(query.filters) > 0

  // A shared link may point past the last page (e.g. after deletes): step back
  useEffect(() => {
    if (result.isSuccess && rows.length === 0 && total > 0 && query.page > 0) {
      setQuery({ page: Math.max(0, Math.ceil(total / query.pageSize) - 1) }, { replace: true })
    }
  }, [result.isSuccess, rows.length, total, query.page, query.pageSize, setQuery])

  const renderCell = useCallback(
    (column: GridColumn<T>, row: T): ReactNode => {
      if (column.sensitive) {
        const value = columnValue(column, row)
        return (
          <MaskedCell
            value={value === null || value === undefined ? '' : String(value)}
            label={columnHeader(column)}
            canReveal={canReveal}
          />
        )
      }
      if (column.renderValue) return column.renderValue(row)
      return formatPlain(columnValue(column, row), t('common:yes'), t('common:no'))
    },
    [canReveal, t],
  )

  const mrtColumns = useMemo<MRT_ColumnDef<T>[]>(
    () =>
      columns.map((column) => {
        const { renderValue, exportValue, sensitive, filter, card, ...rest } = column
        void [renderValue, exportValue, sensitive, filter, card]
        return {
          ...rest,
          Cell: rest.Cell ?? (({ row }) => renderCell(column, row.original)),
        } as MRT_ColumnDef<T>
      }),
    [columns, renderCell],
  )

  const visibleColumns = columns.filter((c) => columnVisibility[columnId(c)] !== false)

  const { exporting, exportCsv } = useGridExport<T>()
  const onExport = () => {
    exportCsv({
      fetcher,
      columns: visibleColumns,
      query,
      fileName: exportFileName ?? label,
      canReveal,
    })
      .then((count) => toast.success(t('exportDone', { count })))
      .catch(() => toast.error(t('exportFailed')))
  }

  const onSearch = useCallback(
    (search: string) => setQuery({ search, page: 0 }, { replace: true }),
    [setQuery],
  )

  const applyView = (view: SavedView) => {
    setQuery({ ...view.query, page: 0 })
    if (view.layout.columnVisibility) setColumnVisibility(view.layout.columnVisibility)
    if (view.layout.columnPinning) setColumnPinning(view.layout.columnPinning)
    if (view.layout.density) setDensity(view.layout.density)
  }

  const clearCriteria = () => setQuery({ search: '', filters: {}, page: 0 })

  const fallback = result.isError ? (
    <GridErrorState
      message={result.error instanceof Error ? result.error.message : undefined}
      onRetry={() => void result.refetch()}
      retrying={result.isFetching}
    />
  ) : (
    <GridEmptyState
      filtered={hasCriteria}
      title={empty?.title}
      description={empty?.description}
      action={empty?.action}
      onClearFilters={clearCriteria}
    />
  )

  const pagination: MRT_PaginationState = { pageIndex: query.page, pageSize: query.pageSize }
  const sorting: MRT_SortingState = query.sort

  const table = useMaterialReactTable<T>({
    columns: mrtColumns,
    data: rows,
    getRowId: rowId,
    rowCount: total,
    localization,
    layoutMode: 'semantic',

    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    enableFilters: false,
    enableGlobalFilter: false,
    enableColumnFilters: false,
    enableTopToolbar: false,
    enableFullScreenToggle: false,
    enableStickyHeader: true,
    enableColumnPinning: true,
    enableDensityToggle: true,
    enableHiding: true,
    enableMultiSort: true,
    enableKeyboardShortcuts: true,
    // Pages are ≤ 100 rows; virtualization stays off (also keeps rows in the DOM for tests)
    enableRowVirtualization: false,
    enableColumnVirtualization: false,
    enableRowSelection: selectable,
    enableRowActions: Boolean(rowActions),
    positionActionsColumn: 'last',
    positionToolbarAlertBanner: 'none',

    renderDetailPanel: renderDetailPanel ? ({ row }) => renderDetailPanel(row.original) : undefined,
    renderRowActionMenuItems: rowActions
      ? ({ row, closeMenu, table: tableInstance }) =>
          rowActions(row.original).map((action) => (
            <MRT_ActionMenuItem
              key={action.key}
              icon={action.icon ?? <span aria-hidden />}
              label={action.label}
              table={tableInstance}
              disabled={action.disabled}
              className={action.destructive ? 'text-critical' : undefined}
              onClick={() => {
                closeMenu()
                action.onClick(row.original)
              }}
            />
          ))
      : undefined,
    renderEmptyRowsFallback: () => fallback,

    state: {
      pagination,
      sorting,
      density,
      columnVisibility,
      columnPinning,
      rowSelection,
      isLoading: result.isPending,
      showSkeletons: result.isPending,
      showProgressBars: result.isFetching && !result.isPending,
    },
    onPaginationChange: (updater) => {
      const next = resolve(updater, pagination)
      setQuery({
        pageSize: next.pageSize,
        page: next.pageSize !== query.pageSize ? 0 : next.pageIndex,
      })
    },
    onSortingChange: (updater) => {
      const next = resolve(updater, sorting)
      setQuery({ sort: next.map(({ id: sortId, desc }) => ({ id: sortId, desc })), page: 0 })
    },
    onRowSelectionChange: (updater) => updateSelection(resolve(updater, rowSelection)),
    onDensityChange: setDensity,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,

    mrtTheme: (theme) => ({ baseBackgroundColor: theme.palette.background.paper }),
    muiPaginationProps: {
      rowsPerPageOptions: [...PAGE_SIZES],
      showFirstButton: true,
      showLastButton: true,
    },
    muiTablePaperProps: {
      elevation: 0,
      className: 'overflow-hidden rounded-xl border bg-card shadow-card',
    },
    muiTableContainerProps: { className: 'max-h-[min(70vh,720px)]' },
    muiTableHeadCellProps: { className: 'text-xs font-semibold text-muted-foreground' },
    muiTableBodyCellProps: ({ row }) => ({
      className: 'text-xs',
      onKeyDown: onRowClick
        ? (e) => {
            if (e.key === 'Enter' && e.target === e.currentTarget) onRowClick(row.original)
          }
        : undefined,
    }),
    muiTableBodyRowProps: ({ row }) =>
      onRowClick
        ? {
            className: 'cursor-pointer',
            onClick: (e) => {
              if (!isInteractive(e.target)) onRowClick(row.original)
            },
          }
        : {},
    muiSelectCheckboxProps: ({ row }) => ({
      inputProps: { 'aria-label': t('selectRow', { name: rowLabel(row.original) }) },
    }),
  })

  const from = total === 0 ? 0 : query.page * query.pageSize + 1
  const to = Math.min(total, (query.page + 1) * query.pageSize)
  const status = result.isPending
    ? t('common:loading')
    : total === 0
      ? t('noResults')
      : t('showing', { from, to, total })

  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-2">
      <DataGridToolbar
        table={table}
        gridId={id}
        columns={columns}
        query={query}
        onSearch={onSearch}
        onFiltersChange={(filters) => setQuery({ filters, page: 0 })}
        viewStore={viewStore}
        captureView={() => ({
          query: {
            pageSize: query.pageSize,
            sort: query.sort,
            search: query.search,
            filters: query.filters,
          },
          layout: { columnVisibility, columnPinning, density },
        })}
        onApplyView={applyView}
        onExport={canExport ? onExport : undefined}
        exporting={exporting}
        compact={compact}
        actions={toolbarActions}
      />

      <p aria-live="polite" className="text-[11px] text-muted-foreground tabular-nums">
        {status}
      </p>

      {selectable && selectedRows.length > 0 && (
        <DataGridBulkBar
          selectedRows={selectedRows}
          actions={bulkActions}
          onClear={() => updateSelection({})}
        />
      )}

      {compact ? (
        <div className="flex flex-col gap-2">
          {result.isPending ? (
            <GridCardsSkeleton />
          ) : rows.length === 0 ? (
            <div className="rounded-xl border bg-card shadow-card">{fallback}</div>
          ) : (
            <DataGridCards
              rows={rows}
              columns={visibleColumns}
              rowId={rowId}
              rowLabel={rowLabel}
              renderCell={renderCell}
              selectable={selectable}
              selection={rowSelection}
              onToggleRow={(row) => {
                const key = rowId(row)
                updateSelection({ ...rowSelection, [key]: !rowSelection[key] })
              }}
              rowActions={rowActions}
              onRowClick={onRowClick}
            />
          )}
          {total > 0 && (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <MRT_TablePagination table={table} />
            </div>
          )}
        </div>
      ) : (
        <MaterialReactTable table={table} />
      )}
    </section>
  )
}
