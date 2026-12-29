import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  Copy,
  Download,
  Inbox,
  ListPlus,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RotateCw,
  Search,
  SearchX,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, useEffect, useEffectEvent, useId, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import {
  fetchAllMasterRows,
  useMasterList,
  useMasterMutations,
  useMasterOptions,
  type ListParams,
  type LocalName,
  type MasterRecord,
} from '@/api/mastersApi'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { auditService } from '@/api/privacyApi'
import { geoLevelLabel } from '@/api/referenceApi'
import { downloadCsv, toCsv } from '@/lib/csv'
import { maskValue } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'
import { useTerm } from '@/lib/i18n/terms'
import { Tip } from '@/components/ui/tooltip'
import { cn, readPath } from '@/lib/utils'
import { getMaster } from '../configs'
import type { MasterColumn, MasterConfig } from '../types'
import { CsvImportDialog } from './csv-import-dialog'
import { MasterCell } from './master-cell'
import { MasterFormDialog, type FormMode } from './master-form-dialog'

// ---------------------------------------------------------------------------
// Table state: kept in the URL (q, sort, page, size, f.<field>) so views can be
// shared and Back works. Nested tables keep the same state locally.
// ---------------------------------------------------------------------------

const PAGE_SIZES = [10, 25, 50, 100]
const DEFAULT_PAGE_SIZE = 25
const SEARCH_DELAY_MS = 300

interface TableQuery {
  search: string
  sort: string
  page: number
  pageSize: number
  filters: Record<string, string>
}

const TABLE_KEYS = ['q', 'sort', 'page', 'size']

function readQuery(params: URLSearchParams, defaultSort: string): TableQuery {
  const page = Number(params.get('page'))
  const size = Number(params.get('size'))
  return {
    search: params.get('q') ?? '',
    sort: params.get('sort') ?? defaultSort,
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
    pageSize: PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE,
    filters: Object.fromEntries(
      [...params].filter(([k, v]) => k.startsWith('f.') && v).map(([k, v]) => [k.slice(2), v]),
    ),
  }
}

function writeQuery(prev: URLSearchParams, query: TableQuery, defaultSort: string) {
  const next = new URLSearchParams()
  for (const [k, v] of prev) if (!TABLE_KEYS.includes(k) && !k.startsWith('f.')) next.append(k, v)
  if (query.search) next.set('q', query.search)
  if (query.sort !== defaultSort) next.set('sort', query.sort)
  if (query.page > 0) next.set('page', String(query.page + 1))
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('size', String(query.pageSize))
  for (const [k, v] of Object.entries(query.filters)) if (v) next.set(`f.${k}`, v)
  return next
}

function useTableQuery(syncUrl: boolean, defaultSort: string) {
  const [params, setParams] = useSearchParams()
  const [local, setLocal] = useState(() => new URLSearchParams())
  const query = readQuery(syncUrl ? params : local, defaultSort)

  /** Page, sort and filter changes add a history entry; search typing replaces it */
  const update = (changes: Partial<TableQuery>, replace = false) => {
    const apply = (prev: URLSearchParams) =>
      writeQuery(prev, { ...readQuery(prev, defaultSort), ...changes }, defaultSort)
    if (syncUrl) setParams(apply, { replace })
    else setLocal(apply)
  }
  return [query, update] as const
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const filterKey = (column: MasterColumn) => column.filter?.key ?? column.key

function sortKeyOf(column: MasterColumn) {
  if (column.sortKey === false) return undefined
  return column.sortKey ?? (column.type === 'localName' ? `${column.key}.en` : column.key)
}

function displayName(row: MasterRecord) {
  return typeof row.name === 'string'
    ? row.name
    : ((row.name as LocalName | undefined)?.en ?? row.code)
}

function exportValues(column: MasterColumn, row: MasterRecord): unknown[] {
  const value = readPath(row, column.key)
  switch (column.type) {
    case 'localName': {
      const name = value as LocalName | undefined
      return [name?.en, name?.hi, name?.mr]
    }
    case 'status':
      return [value ? 'Active' : 'Inactive']
    case 'masked':
      return [value ? maskValue(String(value)) : '']
    case 'priority':
      return [row.priorityName ?? value]
    case 'yesNo':
      return [value ? 'Yes' : 'No']
    case 'geoLevel':
      return [geoLevelLabel(value)]
    default:
      return [value]
  }
}

interface RowAction {
  label: string
  icon: LucideIcon
  onClick: () => void
  destructive?: boolean
}

// ---------------------------------------------------------------------------
// MasterTable
// ---------------------------------------------------------------------------

interface MasterTableProps {
  config: MasterConfig
  /** Always-applied filters, e.g. { parentId } for the children of a place in Geography */
  fixedFilters?: Record<string, string>
  /** Keep state in the URL (default). Nested tables keep it locally. */
  syncUrl?: boolean
  /** Compact version for detail rows */
  nested?: boolean
  /** Replaces the default title block */
  heading?: ReactNode
  hideAdd?: boolean
  /** Prefilled values for Add, e.g. the parent */
  addDefaults?: Record<string, unknown>
  lockedFields?: string[]
  /** Extra per-row actions, e.g. Move in Geography */
  extraRowActions?: (row: MasterRecord) => RowAction[]
  /** Makes the name a link-like button, e.g. drill down in Geography */
  onOpenRow?: (row: MasterRecord) => void
}

/** Config-driven list for any master: search, filter, sort, paginate, add, edit, (de)activate, import, export. */
export function MasterTable({
  config,
  fixedFilters = {},
  syncUrl = true,
  nested = false,
  heading,
  hideAdd = false,
  addDefaults,
  lockedFields,
  extraRowActions,
  onOpenRow,
}: MasterTableProps) {
  const headingId = useId()
  const tt = useTerm()
  const { language } = useLanguage()
  const title = tt(config.title)
  const [query, setQuery] = useTableQuery(syncUrl, config.defaultSort)
  const params: ListParams = {
    page: query.page,
    pageSize: query.pageSize,
    sort: query.sort,
    search: query.search,
    filters: { ...query.filters, ...fixedFilters },
  }
  const list = useMasterList(config.key, params)
  const { setActive, remove } = useMasterMutations(config.key)

  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / query.pageSize))
  const editable = !config.readOnly
  // Singletons (one record per installation) can only be edited
  const multi = editable && !config.singleton
  const hasCriteria = query.search !== '' || Object.keys(query.filters).length > 0
  const detail = config.detail ? getMaster(config.detail.master) : undefined
  const filterColumns = config.columns.filter((c) => c.filter && !(filterKey(c) in fixedFilters))
  const titleColumn = config.columns.find((c) => c.card === 'title') ?? config.columns[0]!

  const [form, setForm] = useState<{
    mode: FormMode
    record?: MasterRecord
    defaults?: Record<string, unknown>
    locked?: string[]
  } | null>(null)
  const [importing, setImporting] = useState(false)
  const [confirm, setConfirm] = useState<{
    kind: 'deactivate' | 'delete'
    rows: MasterRecord[]
  } | null>(null)
  const [expanded, setExpanded] = useState<string[]>([])
  const [exporting, setExporting] = useState(false)

  // Selection belongs to the current result set; changing page/filters clears it
  const selectionKey = JSON.stringify(params)
  const [selection, setSelection] = useState({ key: selectionKey, ids: [] as string[] })
  const selected = selection.key === selectionKey ? selection.ids : []
  const setSelected = (ids: string[]) => setSelection({ key: selectionKey, ids })
  const selectedRows = rows.filter((r) => selected.includes(r.id))

  // A shared link may point past the last page (e.g. after deletes): step back
  useEffect(() => {
    if (list.isSuccess && rows.length === 0 && total > 0 && query.page > 0) {
      setQuery({ page: Math.ceil(total / query.pageSize) - 1 }, true)
    }
  })

  const setRowsActive = async (targets: MasterRecord[], active: boolean) => {
    try {
      await setActive.mutateAsync({ ids: targets.map((r) => r.id), active })
      toast.success(
        `${active ? 'Activated' : 'Deactivated'} ${targets.length === 1 ? targets[0]!.code : `${targets.length} records`}`,
      )
      setSelected([])
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update')
    }
  }

  const confirmAction = async () => {
    if (!confirm) return
    if (confirm.kind === 'deactivate') {
      await setRowsActive(confirm.rows, false)
    } else {
      try {
        await remove.mutateAsync(confirm.rows[0]!.id)
        toast.success(`Deleted ${confirm.rows[0]!.code}`)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not delete')
      }
    }
    setConfirm(null)
  }

  const actionsFor = (row: MasterRecord): RowAction[] => {
    const extra = extraRowActions?.(row) ?? []
    if (!editable) return extra
    if (config.singleton) {
      return [
        { label: tt('Edit'), icon: Pencil, onClick: () => setForm({ mode: 'edit', record: row }) },
      ]
    }
    return [
      { label: tt('Edit'), icon: Pencil, onClick: () => setForm({ mode: 'edit', record: row }) },
      {
        label: tt('Duplicate'),
        icon: Copy,
        onClick: () => setForm({ mode: 'duplicate', record: row }),
      },
      ...(config.hasHierarchy && !row.parentId
        ? [
            {
              label: tt('Add subcategory'),
              icon: ListPlus,
              onClick: () =>
                setForm({
                  mode: 'add',
                  defaults: {
                    parentId: row.id,
                    departmentId: row.departmentId,
                    priorityId: row.priorityId,
                    slaHours: row.slaHours,
                  },
                  locked: ['parentId'],
                }),
            },
          ]
        : []),
      ...extra,
      row.active
        ? {
            label: tt('Deactivate'),
            icon: PowerOff,
            onClick: () => setConfirm({ kind: 'deactivate', rows: [row] }),
          }
        : { label: tt('Activate'), icon: Power, onClick: () => void setRowsActive([row], true) },
      // Delete only when nothing references the record; otherwise deactivate
      ...(row.usageCount === 0
        ? [
            {
              label: tt('Delete'),
              icon: Trash2,
              destructive: true,
              onClick: () => setConfirm({ kind: 'delete', rows: [row] }),
            },
          ]
        : []),
    ]
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const all = await fetchAllMasterRows(config.key, params)
      const header = config.columns.flatMap((c) =>
        c.type === 'localName'
          ? [c.header, `${c.header} (Hindi)`, `${c.header} (Marathi)`]
          : [c.header],
      )
      const body = all.map((row) => config.columns.flatMap((c) => exportValues(c, row)))
      downloadCsv(
        `${config.key}-${new Date().toISOString().slice(0, 10)}.csv`,
        toCsv([header, ...body]),
      )
      // CSV files leave the system: record who exported what
      void auditService
        .recordExport(`masters/${config.key}`, all.length, filterSummary(params))
        .catch(() => {})
      toast.success(`Exported ${all.length} rows`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  const openAdd = () => setForm({ mode: 'add', defaults: addDefaults, locked: lockedFields })
  const toggleExpanded = (id: string) =>
    setExpanded((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const renderTitle = (row: MasterRecord) =>
    onOpenRow ? (
      <button
        type="button"
        onClick={() => onOpenRow(row)}
        className="rounded text-left hover:underline focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
      >
        <MasterCell column={titleColumn} row={row} />
      </button>
    ) : (
      <MasterCell column={titleColumn} row={row} />
    )

  const renderDetail = (row: MasterRecord) =>
    detail &&
    config.detail && (
      <MasterTable
        config={detail}
        nested
        syncUrl={false}
        fixedFilters={{ [config.detail.foreignKey]: row.id }}
        addDefaults={{ [config.detail.foreignKey]: row.id }}
        lockedFields={[config.detail.foreignKey]}
        heading={
          <h3 className="text-xs font-semibold tracking-wider uppercase">
            {config.detail.title} · {displayName(row)}
          </h3>
        }
      />
    )

  const addButton = multi && !hideAdd && (
    <Button size="sm" className="h-8 px-3 text-xs" onClick={openAdd}>
      <Plus className="size-3.5" aria-hidden />
      {tt('Add')}
    </Button>
  )

  // ---- states shown instead of rows ----
  const emptyState = list.isError ? (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="rounded-xl bg-critical/10 p-3 text-critical">
        <CircleAlert className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-semibold">Couldn’t load {config.title.toLowerCase()}</p>
      <p className="max-w-sm text-xs text-muted-foreground">{list.error.message}</p>
      <Button
        variant="outline"
        size="sm"
        className="mt-1"
        onClick={() => void list.refetch()}
        disabled={list.isFetching}
      >
        <RotateCw className={cn('size-3.5', list.isFetching && 'animate-spin')} aria-hidden />
        Retry
      </Button>
    </div>
  ) : (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="rounded-xl bg-muted p-3 text-muted-foreground">
        {hasCriteria ? (
          <SearchX className="size-5" aria-hidden />
        ) : (
          <Inbox className="size-5" aria-hidden />
        )}
      </span>
      <p className="text-sm font-semibold">
        {hasCriteria
          ? tt('No matching records')
          : language === 'en'
            ? `No ${config.title.toLowerCase()} yet`
            : tt('No records yet')}
      </p>
      <p className="max-w-sm text-xs text-muted-foreground">
        {hasCriteria
          ? tt('Try a different search or clear the filters.')
          : tt('Records you add will appear here.')}
      </p>
      {hasCriteria ? (
        <Button
          variant="outline"
          size="sm"
          className="mt-1"
          onClick={() => setQuery({ search: '', filters: {}, page: 0 })}
        >
          Clear filters
        </Button>
      ) : (
        addButton
      )}
    </div>
  )

  const showRows = !list.isPending && !list.isError && rows.length > 0
  const from = total === 0 ? 0 : query.page * query.pageSize + 1
  const to = Math.min(total, (query.page + 1) * query.pageSize)
  const columnCount = config.columns.length + (multi ? 1 : 0) + (detail ? 1 : 0) + 1

  return (
    <section
      aria-labelledby={heading || nested ? undefined : headingId}
      aria-label={heading || nested ? title : undefined}
      className="flex min-w-0 flex-col gap-3"
    >
      {heading ??
        (!nested && (
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h1
                id={headingId}
                className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight"
              >
                {title}
                {list.data && <Badge variant="soft">{total}</Badge>}
                {config.readOnly && <Badge variant="outline">{tt('Read-only')}</Badge>}
              </h1>
              <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">
                {config.description && tt(config.description)}
              </p>
            </div>
          </header>
        ))}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox
          value={query.search}
          onChange={(search) => setQuery({ search, page: 0 }, true)}
          label={`Search ${config.title.toLowerCase()}`}
        />
        {filterColumns.map((column) => (
          <FilterSelect
            key={column.key}
            column={column}
            value={query.filters[filterKey(column)] ?? ''}
            onChange={(value) => {
              const filters = { ...query.filters }
              if (value) filters[filterKey(column)] = value
              else delete filters[filterKey(column)]
              setQuery({ filters, page: 0 })
            }}
          />
        ))}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Button
            loading={exporting}
            variant="outline"
            size="sm"
            className="h-8 px-3 text-xs"
            onClick={() => void exportCsv()}
            disabled={exporting || total === 0}
          >
            <Download className="size-3.5" aria-hidden />
            {exporting ? tt('Exporting…') : tt('Export')}
          </Button>
          {multi && config.importMapping && !nested && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => setImporting(true)}
            >
              <Upload className="size-3.5" aria-hidden />
              {tt('Import')}
            </Button>
          )}
          {addButton}
        </div>
      </div>

      {/* Bulk bar */}
      {selectedRows.length > 0 && (
        <section
          className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5"
          aria-label="Bulk actions"
        >
          <span className="text-xs font-semibold tabular-nums">
            {selectedRows.length} {tt('selected')}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => void setRowsActive(selectedRows, true)}
          >
            <Power className="size-3.5" aria-hidden />
            {tt('Activate')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => setConfirm({ kind: 'deactivate', rows: selectedRows })}
          >
            <PowerOff className="size-3.5" aria-hidden />
            {tt('Deactivate')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7 px-2 text-xs"
            onClick={() => setSelected([])}
          >
            <X className="size-3.5" aria-hidden />
            {tt('Clear')}
          </Button>
        </section>
      )}

      {/* Table (md and up) */}
      <div
        className={cn(
          'hidden overflow-hidden rounded-xl border bg-card shadow-card md:block',
          nested && 'shadow-none',
        )}
      >
        <div className={cn('overflow-auto', !nested && 'max-h-[70vh]')}>
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10 bg-muted text-left text-muted-foreground">
              <tr className="border-b">
                {multi && (
                  <th className="w-8 px-3 py-2">
                    <SelectAll
                      ids={rows.map((r) => r.id)}
                      selected={selected}
                      onChange={setSelected}
                      disabled={!showRows}
                    />
                  </th>
                )}
                {detail && (
                  <th className="w-8 px-1 py-2">
                    <span className="sr-only">{config.detail?.title}</span>
                  </th>
                )}
                {config.columns.map((column) => {
                  const sortKey = sortKeyOf(column)
                  const direction =
                    query.sort === sortKey
                      ? 'ascending'
                      : query.sort === `-${sortKey}`
                        ? 'descending'
                        : undefined
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={direction ?? (sortKey ? 'none' : undefined)}
                      className="px-3 py-2 font-semibold whitespace-nowrap"
                    >
                      {sortKey ? (
                        <button
                          type="button"
                          onClick={() =>
                            setQuery({
                              sort:
                                direction === 'ascending'
                                  ? `-${sortKey}`
                                  : direction === 'descending'
                                    ? config.defaultSort
                                    : sortKey,
                              page: 0,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                        >
                          {tt(column.header)}
                          {direction === 'ascending' ? (
                            <ArrowUp className="size-3" aria-hidden />
                          ) : direction === 'descending' ? (
                            <ArrowDown className="size-3" aria-hidden />
                          ) : (
                            <ChevronsUpDown className="size-3 opacity-50" aria-hidden />
                          )}
                        </button>
                      ) : (
                        tt(column.header)
                      )}
                    </th>
                  )
                })}
                <th className="px-3 py-2 text-right font-semibold">
                  <span className="sr-only">{tt('Actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.isPending && (
                <tr>
                  <td colSpan={columnCount} className="px-3 py-3">
                    <span className="sr-only">Loading…</span>
                    <span className="flex flex-col gap-4" aria-hidden>
                      {Array.from({ length: 6 }, (_, i) => (
                        <span key={i} className="block h-3 animate-pulse rounded bg-muted" />
                      ))}
                    </span>
                  </td>
                </tr>
              )}
              {!list.isPending && !showRows && (
                <tr>
                  <td colSpan={columnCount}>{emptyState}</td>
                </tr>
              )}
              {showRows &&
                rows.map((row) => {
                  const isOpen = expanded.includes(row.id)
                  const detailId = `${headingId}-${row.id}-detail`
                  return (
                    <Fragment key={row.id}>
                      <tr
                        className={cn(
                          'border-b align-top last:border-0 hover:bg-muted/60',
                          selected.includes(row.id) && 'bg-primary/5',
                          list.isFetching && 'opacity-70',
                        )}
                      >
                        {multi && (
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              aria-label={`Select ${displayName(row)}`}
                              checked={selected.includes(row.id)}
                              onChange={(e) =>
                                setSelected(
                                  e.target.checked
                                    ? [...selected, row.id]
                                    : selected.filter((id) => id !== row.id),
                                )
                              }
                              className="size-3.5 accent-primary"
                            />
                          </td>
                        )}
                        {detail && (
                          <td className="px-1 py-1.5">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={detailId}
                              aria-label={`${isOpen ? 'Hide' : 'Show'} ${config.detail?.title.toLowerCase()} of ${displayName(row)}`}
                              onClick={() => toggleExpanded(row.id)}
                              className="rounded p-1 text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                            >
                              {isOpen ? (
                                <ChevronDown className="size-3.5" />
                              ) : (
                                <ChevronRight className="size-3.5" />
                              )}
                            </button>
                          </td>
                        )}
                        {config.columns.map((column) => (
                          <td
                            key={column.key}
                            className={cn('px-3 py-2', column === titleColumn && 'min-w-40')}
                          >
                            {column === titleColumn ? (
                              renderTitle(row)
                            ) : (
                              <MasterCell column={column} row={row} />
                            )}
                          </td>
                        ))}
                        <td className="px-2 py-1.5">
                          <RowActions actions={actionsFor(row)} name={displayName(row)} />
                        </td>
                      </tr>
                      {isOpen && (
                        <tr id={detailId} className="border-b bg-muted/30">
                          <td colSpan={columnCount} className="px-4 py-3">
                            {renderDetail(row)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cards (below md) */}
      <div className="md:hidden">
        {list.isPending ? (
          <ul className="flex flex-col gap-2" aria-hidden>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-card">
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
              </li>
            ))}
          </ul>
        ) : !showRows ? (
          <div className="rounded-xl border bg-card shadow-card">{emptyState}</div>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((row) => {
              const isOpen = expanded.includes(row.id)
              const meta = config.columns.filter(
                (c) => c !== titleColumn && (c.card ?? 'meta') === 'meta' && c.type !== 'status',
              )
              const subtitle = config.columns.find((c) => c.card === 'subtitle')
              const statusColumn = config.columns.find((c) => c.type === 'status')
              return (
                <li
                  key={row.id}
                  className={cn(
                    'rounded-xl border bg-card p-3 shadow-card',
                    selected.includes(row.id) && 'border-primary/40 bg-primary/5',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {multi && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${displayName(row)}`}
                        checked={selected.includes(row.id)}
                        onChange={(e) =>
                          setSelected(
                            e.target.checked
                              ? [...selected, row.id]
                              : selected.filter((id) => id !== row.id),
                          )
                        }
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                      />
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      {renderTitle(row)}
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {subtitle && <MasterCell column={subtitle} row={row} />}
                        {statusColumn && <MasterCell column={statusColumn} row={row} />}
                      </div>
                    </div>
                  </div>
                  {meta.length > 0 && (
                    <dl className="mt-2.5 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1 border-t pt-2.5 text-xs">
                      {meta.map((c) => (
                        <div key={c.key} className="contents">
                          <dt className="text-muted-foreground">{c.header}</dt>
                          <dd className="min-w-0 break-words">
                            <MasterCell column={c} row={row} />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                    {detail ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        aria-expanded={isOpen}
                        onClick={() => toggleExpanded(row.id)}
                      >
                        {isOpen ? (
                          <ChevronDown className="size-3.5" />
                        ) : (
                          <ChevronRight className="size-3.5" />
                        )}
                        {config.detail?.title}
                      </Button>
                    ) : (
                      <span />
                    )}
                    <RowActions actions={actionsFor(row)} name={displayName(row)} />
                  </div>
                  {isOpen && <div className="mt-2 border-t pt-3">{renderDetail(row)}</div>}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p aria-live="polite" className="tabular-nums">
          {list.isPending
            ? tt('Loading…')
            : list.isError
              ? ''
              : total === 0
                ? tt('No results')
                : language === 'mr'
                  ? `${total} पैकी ${from}–${to}`
                  : language === 'hi'
                    ? `${total} में से ${from}–${to}`
                    : `Showing ${from}–${to} of ${total}`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            {tt('Rows per page')}
            <select
              value={query.pageSize}
              onChange={(e) => setQuery({ pageSize: Number(e.target.value), page: 0 })}
              className="h-7 rounded-md border bg-card px-1.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <span className="tabular-nums">
            {language === 'mr'
              ? `पान ${query.page + 1} / ${pageCount}`
              : language === 'hi'
                ? `पृष्ठ ${query.page + 1} / ${pageCount}`
                : `Page ${query.page + 1} of ${pageCount}`}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            aria-label="Previous page"
            disabled={query.page === 0}
            onClick={() => setQuery({ page: query.page - 1 })}
          >
            <ChevronLeft className="size-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            aria-label="Next page"
            disabled={query.page + 1 >= pageCount}
            onClick={() => setQuery({ page: query.page + 1 })}
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Dialogs */}
      {form && (
        <MasterFormDialog
          config={config}
          mode={form.mode}
          record={form.record}
          defaults={form.defaults}
          locked={form.locked}
          onClose={() => setForm(null)}
        />
      )}
      {importing && <CsvImportDialog config={config} onClose={() => setImporting(false)} />}
      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'delete' ? tt('Delete record?') : tt('Deactivate?')}
        message={
          confirm?.kind === 'delete'
            ? `${confirm.rows[0]?.code} isn’t used anywhere and will be removed permanently.`
            : `${confirm?.rows.length === 1 ? confirm.rows[0]?.code : `${confirm?.rows.length} records`} will be hidden from selection lists. You can activate ${confirm?.rows.length === 1 ? 'it' : 'them'} again later.`
        }
        confirmLabel={confirm?.kind === 'delete' ? tt('Delete') : tt('Deactivate')}
        destructive
        busy={setActive.isPending || remove.isPending}
        onConfirm={() => void confirmAction()}
        onClose={() => setConfirm(null)}
      />
    </section>
  )
}

// ---------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------

function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const tt = useTerm()
  const id = useId()
  // Local text so typing stays responsive; commit after a short pause
  const [text, setText] = useState(value)
  const [committed, setCommitted] = useState(value)
  if (value !== committed) {
    // Changed from outside (Back button, Clear filters)
    setCommitted(value)
    setText(value)
  }

  const commit = useEffectEvent((next: string) => onChange(next))
  useEffect(() => {
    if (text === value) return
    const timer = setTimeout(() => commit(text), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text, value])

  return (
    <div className="relative w-full sm:w-60">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        id={id}
        type="search"
        value={text}
        placeholder={tt('Search…')}
        onChange={(e) => setText(e.target.value)}
        className="h-8 w-full rounded-md border bg-card pr-3 pl-8 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/50"
      />
    </div>
  )
}

function FilterSelect({
  column,
  value,
  onChange,
}: {
  column: MasterColumn
  value: string
  onChange: (value: string) => void
}) {
  const tt = useTerm()
  const filter = column.filter!
  const remote = 'source' in filter
  const options = useMasterOptions(
    remote ? filter.source : '',
    remote ? filter.sourceFilters : undefined,
    remote,
  )
  const items = remote ? (options.data ?? []) : filter.options

  return (
    <select
      aria-label={`Filter by ${column.header.toLowerCase()}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-8 max-w-44 min-w-0 flex-1 rounded-md border bg-card px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:flex-none',
        value && 'border-primary/40 font-medium',
      )}
    >
      <option value="">
        {tt('All')} {tt(column.header).toLowerCase()}
      </option>
      {items.map((o) => (
        <option key={o.value} value={o.value}>
          {tt(o.label)}
        </option>
      ))}
    </select>
  )
}

function SelectAll({
  ids,
  selected,
  onChange,
  disabled,
}: {
  ids: string[]
  selected: string[]
  onChange: (ids: string[]) => void
  disabled: boolean
}) {
  const all = ids.length > 0 && ids.every((id) => selected.includes(id))
  const some = !all && ids.some((id) => selected.includes(id))
  return (
    <input
      type="checkbox"
      aria-label="Select all on this page"
      checked={all}
      ref={(el) => {
        if (el) el.indeterminate = some
      }}
      disabled={disabled}
      onChange={() => onChange(all ? [] : ids)}
      className="size-3.5 accent-primary"
    />
  )
}

function RowActions({ actions, name }: { actions: RowAction[]; name: string }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      {actions.map((action) => (
        <Tip key={action.label} label={action.label}>
          <button
            type="button"
            aria-label={`${action.label} ${name}`}
            onClick={action.onClick}
            className={cn(
              'rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
              action.destructive && 'hover:text-critical',
            )}
          >
            <action.icon className="size-3.5" aria-hidden />
          </button>
        </Tip>
      ))}
    </div>
  )
}

/** search and filters of an export, for the audit log (e.g. "search: patil; role: OPERATOR") */
function filterSummary(params: { search?: string; filters?: Record<string, string> }) {
  const parts = [
    ...(params.search ? [`search: ${params.search}`] : []),
    ...Object.entries(params.filters ?? {}).map(([k, v]) => `${k}: ${v}`),
  ]
  return parts.join('; ').slice(0, 300) || undefined
}
