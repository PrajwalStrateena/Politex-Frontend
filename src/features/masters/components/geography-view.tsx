import { ArrowRightLeft, ChevronDown, ChevronRight, Pencil, Plus, Search } from 'lucide-react'
import { useId, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import {
  GEO_LEVELS,
  useGeoChildren,
  useGeoPath,
  useGeoSearch,
  useMasterMutations,
  useMasterOptions,
  type GeoLevel,
  type GeoNode,
  type MasterRecord,
} from '@/api/mastersApi'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Panel } from '@/components/ui/panel'
import { cn } from '@/lib/utils'
import type { MasterConfig } from '../types'
import { MasterFormDialog } from './master-form-dialog'
import { MasterTable } from './master-table'

type GeoDialog =
  | { kind: 'add'; level: GeoLevel }
  | { kind: 'edit'; node: MasterRecord }
  | { kind: 'move'; node: MasterRecord }

const levelLabel = (level: unknown) => GEO_LEVELS[level as GeoLevel]?.label ?? String(level)
const plural = (label: string) => (label.endsWith('y') ? `${label.slice(0, -1)}ies` : `${label}s`)

/** Tree on the left, the selected node's details and a grid of its children on the right. */
export function GeographyView({ config }: { config: MasterConfig }) {
  const [params, setParams] = useSearchParams()
  const roots = useGeoChildren(null)
  const selectedId = params.get('node') ?? roots.data?.[0]?.id ?? null
  const path = useGeoPath(selectedId)
  const node = path.data?.at(-1)
  const childLevels = node ? GEO_LEVELS[node.level].children : []

  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<GeoDialog | null>(null)

  // Keep the selected node's ancestors expanded whenever the selection changes
  const [expanded, setExpanded] = useState<string[]>([])
  const pathKey = path.data?.map((n) => n.id).join('/') ?? ''
  const [expandedFor, setExpandedFor] = useState('')
  if (pathKey !== expandedFor) {
    setExpandedFor(pathKey)
    const ancestors = path.data?.slice(0, -1).map((n) => n.id) ?? []
    setExpanded((ids) => [...new Set([...ids, ...ancestors])])
  }

  // Selecting a node starts its child grid fresh (drops search/sort/page params)
  const select = (id: string) => setParams({ node: id })
  const toggle = (id: string) =>
    setExpanded((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header>
        <h1 className="text-lg font-semibold tracking-tight">{config.title}</h1>
        <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">{config.description}</p>
      </header>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <Panel title="Hierarchy" code="GEO" className="xl:self-start">
          <div className="flex flex-col gap-2 p-2">
            <TreeSearch
              value={search}
              onChange={setSearch}
              onPick={(id) => {
                select(id)
                setSearch('')
              }}
            />
            {search.trim().length < 2 && (
              <ul
                role="tree"
                aria-label="Geography hierarchy"
                className="max-h-[55vh] overflow-y-auto"
              >
                <TreeLevel
                  parentId={null}
                  depth={1}
                  selectedId={selectedId}
                  expanded={expanded}
                  onToggle={toggle}
                  onSelect={select}
                />
              </ul>
            )}
          </div>
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
          {path.isError && (
            <p role="alert" className="rounded-xl border bg-card p-4 text-sm">
              Couldn’t load this place.{' '}
              <button type="button" className="underline" onClick={() => void path.refetch()}>
                Retry
              </button>
            </p>
          )}
          {node && (
            <>
              <section
                aria-label="Selected place"
                className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-card"
              >
                <nav aria-label="Breadcrumb">
                  <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    {path.data!.map((crumb, i, all) => (
                      <li key={crumb.id} className="flex items-center gap-1">
                        {i < all.length - 1 ? (
                          <>
                            <button
                              type="button"
                              onClick={() => select(crumb.id)}
                              className="rounded hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                            >
                              {crumb.name.en}
                            </button>
                            <ChevronRight className="size-3" aria-hidden />
                          </>
                        ) : (
                          <span aria-current="page" className="font-medium text-foreground">
                            {crumb.name.en}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                </nav>

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold">
                      {node.name.en}
                      <Badge variant="soft">{levelLabel(node.level)}</Badge>
                      {!node.active && <Badge variant="outline">Inactive</Badge>}
                    </h2>
                    {(node.name.mr || node.name.hi) && (
                      <p className="mt-0.5 text-sm break-words text-muted-foreground">
                        {node.name.mr && <span lang="mr">{node.name.mr}</span>}
                        {node.name.mr && node.name.hi && node.name.hi !== node.name.mr && ' · '}
                        {node.name.hi && node.name.hi !== node.name.mr && (
                          <span lang="hi">{node.name.hi}</span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className={cn('flex flex-wrap gap-2', config.readOnly && 'hidden')}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3 text-xs"
                      onClick={() => setDialog({ kind: 'edit', node })}
                    >
                      <Pencil className="size-3.5" aria-hidden />
                      Edit
                    </Button>
                    {node.parentId && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-xs"
                        onClick={() => setDialog({ kind: 'move', node })}
                      >
                        <ArrowRightLeft className="size-3.5" aria-hidden />
                        Move
                      </Button>
                    )}
                    {childLevels.length > 1 &&
                      childLevels.map((level) => (
                        <Button
                          key={level}
                          size="sm"
                          className="h-8 px-3 text-xs"
                          onClick={() => setDialog({ kind: 'add', level })}
                        >
                          <Plus className="size-3.5" aria-hidden />
                          Add {levelLabel(level).toLowerCase()}
                        </Button>
                      ))}
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    ['Code', node.code],
                    ['LGD code', node.lgdCode],
                    ['Census code', node.censusCode],
                    ['EC code', node.ecCode],
                    ['Voters', node.voterCount?.toLocaleString('en-IN')],
                    [
                      childLevels.length
                        ? plural(childLevels.map(levelLabel).join(' / '))
                        : 'Children',
                      String(node.childCount),
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-mono break-words">{value || '—'}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {childLevels.length > 0 ? (
                <MasterTable
                  key={node.id}
                  config={config}
                  fixedFilters={{ parentId: node.id }}
                  heading={
                    <h2 className="text-sm font-semibold">
                      {plural(childLevels.map(levelLabel).join(' and '))} in {node.name.en}
                    </h2>
                  }
                  hideAdd={childLevels.length !== 1}
                  addDefaults={{ parentId: node.id, level: childLevels[0] }}
                  lockedFields={['level']}
                  onOpenRow={(row) => select(row.id)}
                  extraRowActions={(row) => [
                    {
                      label: 'Move',
                      icon: ArrowRightLeft,
                      onClick: () => setDialog({ kind: 'move', node: row }),
                    },
                  ]}
                />
              ) : (
                <p className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                  {plural(levelLabel(node.level))} are the lowest level and have no children.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {dialog?.kind === 'add' && node && (
        <MasterFormDialog
          config={config}
          mode="add"
          title={`Add ${levelLabel(dialog.level).toLowerCase()} in ${node.name.en}`}
          defaults={{ parentId: node.id, level: dialog.level }}
          locked={['level']}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'edit' && (
        <MasterFormDialog
          config={config}
          mode="edit"
          record={dialog.node}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'move' && <MoveDialog node={dialog.node} onClose={() => setDialog(null)} />}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

interface TreeProps {
  selectedId: string | null
  expanded: string[]
  onToggle: (id: string) => void
  onSelect: (id: string) => void
}

/** Children of one node, loaded when the node is first expanded */
function TreeLevel({
  parentId,
  depth,
  ...tree
}: TreeProps & { parentId: string | null; depth: number }) {
  const children = useGeoChildren(parentId)
  const indent = { paddingLeft: `${(depth - 1) * 12 + 8}px` }

  if (children.isPending) {
    return (
      <li role="none" className="py-1 text-[11px] text-muted-foreground" style={indent}>
        Loading…
      </li>
    )
  }
  if (children.isError) {
    return (
      <li role="none" className="py-1 text-[11px] text-critical" style={indent}>
        Couldn’t load.{' '}
        <button type="button" className="underline" onClick={() => void children.refetch()}>
          Retry
        </button>
      </li>
    )
  }
  return children.data.map((node) => <TreeItem key={node.id} node={node} depth={depth} {...tree} />)
}

function focusSibling(current: HTMLElement, step: 1 | -1) {
  const tree = current.closest('[role="tree"]')
  const items = Array.from(tree?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])
  items[items.indexOf(current) + step]?.focus()
}

function TreeItem({ node, depth, ...tree }: TreeProps & { node: GeoNode; depth: number }) {
  const isOpen = tree.expanded.includes(node.id)
  const hasChildren = node.childCount > 0
  const isSelected = tree.selectedId === node.id

  const onKeyDown = (e: KeyboardEvent<HTMLLIElement>) => {
    if (e.target !== e.currentTarget) return
    switch (e.key) {
      case 'ArrowDown':
        focusSibling(e.currentTarget, 1)
        break
      case 'ArrowUp':
        focusSibling(e.currentTarget, -1)
        break
      case 'ArrowRight':
        if (hasChildren && !isOpen) tree.onToggle(node.id)
        else if (isOpen) focusSibling(e.currentTarget, 1)
        break
      case 'ArrowLeft':
        if (isOpen) tree.onToggle(node.id)
        else e.currentTarget.parentElement?.closest<HTMLElement>('[role="treeitem"]')?.focus()
        break
      case 'Enter':
      case ' ':
        tree.onSelect(node.id)
        break
      default:
        return
    }
    e.preventDefault()
  }

  return (
    <li
      role="treeitem"
      aria-level={depth}
      aria-expanded={hasChildren ? isOpen : undefined}
      aria-selected={isSelected}
      tabIndex={isSelected || (tree.selectedId === null && depth === 1) ? 0 : -1}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        e.stopPropagation()
        // First click selects and opens; clicking the selected node toggles it
        if (isSelected) {
          if (hasChildren) tree.onToggle(node.id)
        } else {
          tree.onSelect(node.id)
          if (hasChildren && !isOpen) tree.onToggle(node.id)
        }
      }}
      className="group rounded-md outline-none"
    >
      <div
        className={cn(
          'flex cursor-pointer items-center gap-1 rounded-md py-1 pr-2 text-xs group-focus-visible:ring-2 group-focus-visible:ring-primary/50 hover:bg-muted',
          isSelected && 'bg-primary/10 font-semibold',
          !node.active && 'text-muted-foreground',
        )}
        style={{ paddingLeft: `${(depth - 1) * 12 + 4}px` }}
      >
        <span
          className="flex size-4 shrink-0 items-center justify-center text-muted-foreground"
          aria-hidden
        >
          {hasChildren &&
            (isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />)}
        </span>
        <span className="min-w-0 flex-1 truncate" title={node.name.en}>
          {node.name.en}
        </span>
        {hasChildren && (
          <span className="text-[10px] font-normal text-muted-foreground tabular-nums">
            {node.childCount}
          </span>
        )}
      </div>
      {hasChildren && isOpen && (
        // ARIA tree pattern: nested items live in a role="group" list
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        <ul role="group">
          <TreeLevel parentId={node.id} depth={depth + 1} {...tree} />
        </ul>
      )}
    </li>
  )
}

function TreeSearch({
  value,
  onChange,
  onPick,
}: {
  value: string
  onChange: (v: string) => void
  onPick: (id: string) => void
}) {
  const id = useId()
  const results = useGeoSearch(value)
  const active = value.trim().length >= 2

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <label htmlFor={id} className="sr-only">
          Search places
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          id={id}
          type="search"
          value={value}
          placeholder="Search name or code…"
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-full rounded-md border bg-background pr-3 pl-8 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/50"
        />
      </div>
      {active && (
        <div aria-live="polite" className="max-h-[55vh] overflow-y-auto">
          {results.isPending ? (
            <p className="px-2 py-1 text-[11px] text-muted-foreground">Searching…</p>
          ) : results.isError ? (
            <p className="px-2 py-1 text-[11px] text-critical">Search failed.</p>
          ) : results.data.length === 0 ? (
            <p className="px-2 py-1 text-[11px] text-muted-foreground">
              No places match “{value}”.
            </p>
          ) : (
            <ul className="flex flex-col">
              {results.data.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onClick={() => onPick(hit.id)}
                    className="flex w-full flex-col items-start rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="truncate font-medium">{hit.name.en}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {levelLabel(hit.level)}
                      </span>
                    </span>
                    {hit.path && (
                      <span className="truncate text-[11px] text-muted-foreground">{hit.path}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Move
// ---------------------------------------------------------------------------

function MoveDialog({ node, onClose }: { node: MasterRecord; onClose: () => void }) {
  const levelId = useId()
  const selectId = useId()
  const parentLevels = (Object.keys(GEO_LEVELS) as GeoLevel[]).filter((level) =>
    GEO_LEVELS[level].children.includes(node.level as GeoLevel),
  )
  const [parentLevel, setParentLevel] = useState(parentLevels[0])
  const options = useMasterOptions(
    'geography',
    parentLevel ? { level: parentLevel } : undefined,
    Boolean(parentLevel),
  )
  const [parentId, setParentId] = useState('')
  const { move } = useMasterMutations('geography')
  const name = (node.name as GeoNode['name']).en

  const submit = async () => {
    try {
      await move.mutateAsync({ id: node.id, parentId })
      toast.success(`Moved ${name}`)
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not move')
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Move ${name}`}
      description={`Choose where this ${levelLabel(node.level).toLowerCase()} belongs.`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={!parentId || move.isPending} onClick={() => void submit()}>
            {move.isPending ? 'Moving…' : 'Move'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {parentLevels.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={levelId} className="text-xs font-medium">
              Move under a
            </label>
            <select
              id={levelId}
              value={parentLevel}
              onChange={(e) => {
                setParentLevel(e.target.value as GeoLevel)
                setParentId('')
              }}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {parentLevels.map((level) => (
                <option key={level} value={level}>
                  {levelLabel(level)}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={selectId} className="text-xs font-medium">
            New {levelLabel(parentLevel).toLowerCase()}
          </label>
          <select
            id={selectId}
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            disabled={options.isPending}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <option value="">{options.isPending ? 'Loading…' : 'Select…'}</option>
            {options.data
              ?.filter((o) => o.value !== node.parentId)
              .map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
          </select>
        </div>
      </div>
    </Dialog>
  )
}
