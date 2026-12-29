import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Inbox,
  Layers,
  MessageSquarePlus,
  PhoneCall,
  Search,
  Send,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { usePermissions } from '@/api/authApi'
import { useComplaints, useComplaintsMeta, type ComplaintListParams } from '@/api/complaintsApi'
import { useDashboardSummary } from '@/api/constituencyApi'
import { useMasterOptions } from '@/api/mastersApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import {
  ComplaintFormDialog,
  OverdueChip,
  PlaceSelect,
  PriorityChip,
  StatusChip,
} from '@/features/grievances'
import { useNow } from '@/hooks/use-now'
import { formatDateTime, number, relativeTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 25
const selectClass = cn(inputClass, 'h-9 text-xs')

const SORTS = [
  { value: 'dueAt', label: 'Due soonest' },
  { value: '-receivedAt', label: 'Newest first' },
  { value: 'receivedAt', label: 'Oldest first' },
  { value: 'priority', label: 'Most urgent priority' },
  { value: '-updatedAt', label: 'Recently updated' },
]

/** Left edge of each row: the priority, so urgent work stands out while scanning */
const PRIORITY_STRIPE: Record<string, string> = {
  CRITICAL: 'bg-critical',
  HIGH: 'bg-warning',
  MEDIUM: 'bg-series-1/60',
  LOW: 'bg-border',
}

type Tab = 'open' | 'overdue' | 'closed' | 'all'

/**
 * /grievances — every complaint, filterable by ward, status, category, office,
 * priority and date. Filters live in the URL, so a link (e.g. from the
 * dashboard) opens the same list.
 */
export function GrievancesPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const meta = useComplaintsMeta()
  const summary = useDashboardSummary()
  const departments = useMasterOptions('department')
  const priorities = useMasterOptions('priority')
  const now = useNow(60_000).getTime()
  const { can } = usePermissions()
  const canRegister = can('grievances.assign')
  const [creating, setCreating] = useState(() => params.get('new') === '1' && canRegister)
  const [search, setSearch] = useState(params.get('q') ?? '')
  const ids = {
    search: useId(),
    status: useId(),
    ward: useId(),
    category: useId(),
    dept: useId(),
    priority: useId(),
    from: useId(),
    to: useId(),
    sort: useId(),
  }

  const get = (key: string, fallback = '') => params.get(key) ?? fallback
  const status = get('status', 'open')
  const overdue = get('overdue') === '1'
  const page = Number(get('page', '0')) || 0
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    next.delete('new')
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }
  const [showMore, setShowMore] = useState(
    () =>
      Boolean(params.get('from') || params.get('to')) ||
      !['open', 'closed', 'all'].includes(status),
  )

  const query: ComplaintListParams = {
    page,
    pageSize: PAGE_SIZE,
    sort: get('sort', 'dueAt'),
    search: get('q') || undefined,
    open: status === 'open' ? true : status === 'closed' ? false : undefined,
    overdue: overdue || undefined,
    from: get('from') || undefined,
    to: get('to') || undefined,
    resolvedFrom: get('resolvedFrom') || undefined,
    resolvedTo: get('resolvedTo') || undefined,
    filters: {
      status: ['open', 'closed', 'all'].includes(status) ? '' : status,
      ward: get('ward'),
      category: get('category'),
      department: get('department'),
      priority: get('priority'),
      source: get('source'),
    },
  }
  const list = useComplaints(query)
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const tab: Tab | null =
    status === 'open'
      ? overdue
        ? 'overdue'
        : 'open'
      : status === 'closed' || status === 'all'
        ? status
        : null
  const s = summary.data
  const tabs: { id: Tab; label: string; icon: LucideIcon; count?: number; tone: string }[] = [
    {
      id: 'open',
      label: 'Open',
      icon: Inbox,
      count: s?.openComplaints,
      tone: 'text-accent-foreground',
    },
    {
      id: 'overdue',
      label: 'Past SLA',
      icon: Clock,
      count: s?.overdueComplaints,
      tone: 'text-critical',
    },
    {
      id: 'closed',
      label: 'Resolved',
      icon: CheckCircle2,
      count: s?.resolvedComplaints,
      tone: 'text-good',
    },
    { id: 'all', label: 'All', icon: Layers, tone: 'text-muted-foreground' },
  ]
  const selectTab = (id: Tab) =>
    set(
      id === 'overdue'
        ? { status: 'open', overdue: '1' }
        : { status: id === 'open' ? null : id, overdue: null },
    )

  // Active filters as removable chips
  const label = (options: { value: string; label: string }[] | undefined, value: string) =>
    options?.find((o) => o.value === value)?.label ?? value
  const chips: { key: string; text: string; clear: Record<string, null> }[] = []
  if (get('q')) chips.push({ key: 'q', text: `“${get('q')}”`, clear: { q: null } })
  if (get('source'))
    chips.push({
      key: 'source',
      text: label(meta.data?.sources, get('source')),
      clear: { source: null },
    })
  if (get('category'))
    chips.push({
      key: 'category',
      text: label(meta.data?.categories, get('category')),
      clear: { category: null },
    })
  if (get('department'))
    chips.push({
      key: 'department',
      text: label(departments.data, get('department')),
      clear: { department: null },
    })
  if (get('priority'))
    chips.push({
      key: 'priority',
      text: `${label(priorities.data, get('priority'))} priority`,
      clear: { priority: null },
    })
  if (get('ward'))
    chips.push({
      key: 'ward',
      text: `Ward: ${get('ward').replace(/^[A-Z]+-/, '')}`,
      clear: { ward: null },
    })
  if (get('from') || get('to'))
    chips.push({
      key: 'dates',
      text: `Received ${get('from') || '…'} to ${get('to') || '…'}`,
      clear: { from: null, to: null },
    })
  // Resolved or Closed, by when it was resolved (opened from the dashboard's "Resolved this week")
  if (get('resolvedFrom') || get('resolvedTo'))
    chips.push({
      key: 'resolved',
      text: `Resolved ${get('resolvedFrom') || '…'} to ${get('resolvedTo') || '…'}`,
      clear: { resolvedFrom: null, resolvedTo: null },
    })
  if (!tab) {
    const st = meta.data?.statuses.find((x) => x.code === status)
    chips.push({
      key: 'status',
      text: st?.name ?? status,
      clear: { status: null } as Record<string, null>,
    })
  }

  const clearAll = () => {
    setSearch('')
    setParams(new URLSearchParams(), { replace: true })
  }
  const filtered = chips.length > 0 || overdue || status !== 'open'

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <MessageSquarePlus className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Grievances</h1>
            <p className="text-sm text-muted-foreground">
              Register, forward to the office, follow up and close citizen complaints by ward.
            </p>
          </div>
        </div>
        <div className={cn('flex flex-wrap gap-2', !canRegister && 'hidden')}>
          <Link
            to="/grievances/import"
            className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium shadow-card hover:bg-muted"
          >
            <FileSpreadsheet className="size-4 text-accent" aria-hidden /> Import register
          </Link>
          <Button onClick={() => setCreating(true)} className="shadow-card">
            <MessageSquarePlus className="size-4 text-accent" aria-hidden /> Register complaint
          </Button>
        </div>
      </div>

      {/* Status tabs with live counts */}
      <div
        role="tablist"
        aria-label="Complaint status"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {tabs.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(t.id)}
              className={cn(
                'group flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-left shadow-card transition-all hover:-translate-y-px hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
                active && 'border-primary ring-1 ring-primary',
              )}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex size-8 items-center justify-center rounded-lg bg-muted',
                    t.tone,
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-sm font-medium">{t.label}</span>
              </span>
              {t.count !== undefined && (
                <span className="text-xl font-semibold tabular-nums">{number.format(t.count)}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Search and filters */}
      <form
        aria-label="Filter complaints"
        className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-card"
        onSubmit={(e) => {
          e.preventDefault()
          set({ q: search.trim() })
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-60 flex-[2]">
            <label htmlFor={ids.search} className="sr-only">
              Search
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              id={ids.search}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onBlur={() => search.trim() !== get('q') && set({ q: search.trim() })}
              placeholder="Search ticket, name, mobile or village…"
              className={cn(inputClass, 'h-10 pl-9')}
            />
          </div>
          <FilterSelect id={ids.ward} label="Ward or village" className="min-w-40 flex-1">
            <PlaceSelect
              id={ids.ward}
              value={get('ward')}
              onChange={(e) => set({ ward: e.target.value })}
              placeholder="All wards"
              className={selectClass}
            />
          </FilterSelect>
          <FilterSelect id={ids.category} label="Category" className="min-w-40 flex-1">
            <select
              id={ids.category}
              value={get('category')}
              onChange={(e) => set({ category: e.target.value })}
              className={selectClass}
            >
              <option value="">All categories</option>
              {meta.data?.categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </FilterSelect>
          <FilterSelect id={ids.dept} label="Office" className="min-w-40 flex-1">
            <select
              id={ids.dept}
              value={get('department')}
              onChange={(e) => set({ department: e.target.value })}
              className={selectClass}
            >
              <option value="">All offices</option>
              {departments.data?.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </FilterSelect>
          <FilterSelect id={ids.priority} label="Priority" className="min-w-32 flex-1">
            <select
              id={ids.priority}
              value={get('priority')}
              onChange={(e) => set({ priority: e.target.value })}
              className={selectClass}
            >
              <option value="">All priorities</option>
              {priorities.data?.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </FilterSelect>
          <Button
            type="button"
            variant={showMore ? 'default' : 'outline'}
            size="sm"
            className="h-9"
            aria-expanded={showMore}
            onClick={() => setShowMore((v) => !v)}
          >
            <SlidersHorizontal className="size-4" aria-hidden /> More
          </Button>
        </div>

        {showMore && (
          <div className="grid gap-2 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <Labeled id={ids.status} label="Exact status">
              <select
                id={ids.status}
                value={tab ? '' : status}
                onChange={(e) => set({ status: e.target.value || null, overdue: null })}
                className={selectClass}
              >
                <option value="">Use the tabs above</option>
                {meta.data?.statuses.map((x) => (
                  <option key={x.code} value={x.code}>
                    {x.name}
                  </option>
                ))}
              </select>
            </Labeled>
            <Labeled id={ids.from} label="Received from">
              <input
                id={ids.from}
                type="date"
                value={get('from')}
                onChange={(e) => set({ from: e.target.value })}
                className={selectClass}
              />
            </Labeled>
            <Labeled id={ids.to} label="Received to">
              <input
                id={ids.to}
                type="date"
                value={get('to')}
                onChange={(e) => set({ to: e.target.value })}
                className={selectClass}
              />
            </Labeled>
            <Labeled id={ids.sort} label="Sort by">
              <select
                id={ids.sort}
                value={get('sort', 'dueAt')}
                onChange={(e) => set({ sort: e.target.value })}
                className={selectClass}
              >
                {SORTS.map((x) => (
                  <option key={x.value} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </select>
            </Labeled>
          </div>
        )}

        {(chips.length > 0 || filtered) && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {chips.map((c) => (
              <span
                key={c.key}
                className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-2.5"
              >
                {c.text}
                <button
                  type="button"
                  aria-label={`Remove filter ${c.text}`}
                  onClick={() => {
                    if (c.key === 'q') setSearch('')
                    set(c.clear)
                  }}
                  className="rounded-full p-0.5 hover:bg-foreground/10"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            {filtered && (
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 text-muted-foreground underline-offset-2 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </form>

      {/* Results */}
      <section
        aria-label="Complaints"
        className="overflow-hidden rounded-xl border bg-card shadow-card"
      >
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5 text-xs">
          <span className="font-semibold">
            {list.isPending ? (
              <Loader variant="inline" />
            ) : (
              `${number.format(total)} complaint${total === 1 ? '' : 's'}`
            )}
          </span>
          {list.isFetching && !list.isPending && (
            <span className="text-muted-foreground">Updating…</span>
          )}
        </div>

        {list.isError ? (
          <p className="p-6 text-sm text-critical">{list.error.message}</p>
        ) : list.data && list.data.items.length === 0 ? (
          filtered ? (
            <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                <Search className="size-5 text-muted-foreground" aria-hidden />
              </span>
              <p className="font-medium">No complaints match these filters</p>
              <Button size="sm" variant="outline" onClick={clearAll}>
                Reset filters
              </Button>
            </div>
          ) : (
            <EmptyState onCreate={canRegister ? () => setCreating(true) : undefined} />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50">
                <tr className="border-b text-left text-[11px] tracking-wide text-muted-foreground uppercase">
                  <th className="py-2.5 pr-3 pl-5 font-medium">Ticket</th>
                  <th className="px-3 py-2.5 font-medium">Complaint</th>
                  <th className="px-3 py-2.5 font-medium">Ward / village</th>
                  <th className="px-3 py-2.5 font-medium">Office</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Due</th>
                  <th className="px-4 py-2.5 font-medium">Assigned</th>
                </tr>
              </thead>
              <tbody>
                {list.data?.items.map((c) => {
                  const assignee = c.assignedUserName ?? c.assignedCadreName
                  return (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/grievances/${c.ticketNo}`)}
                      className="group cursor-pointer border-b align-top transition-colors last:border-0 hover:bg-muted/50"
                    >
                      <td className="relative py-3 pr-3 pl-5 whitespace-nowrap">
                        <span
                          className={cn(
                            'absolute inset-y-2 left-0 w-1 rounded-r',
                            PRIORITY_STRIPE[c.priority] ?? 'bg-border',
                          )}
                          aria-hidden
                        />
                        <a
                          href={`/grievances/${c.ticketNo}`}
                          onClick={(e) => {
                            e.preventDefault()
                            navigate(`/grievances/${c.ticketNo}`)
                          }}
                          className="font-mono text-[13px] font-semibold underline-offset-2 group-hover:underline"
                        >
                          {c.ticketNo}
                        </a>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatDateTime(c.receivedAt)}
                        </p>
                        <PriorityChip code={c.priority} name={c.priorityName} />
                      </td>
                      <td className="max-w-80 px-3 py-3">
                        <p className="text-[13px] font-medium">{c.categoryName}</p>
                        <p className="line-clamp-2 text-muted-foreground">{c.summary}</p>
                        {c.citizenName && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {c.citizenName}
                            {c.citizenMobileMasked && ` · ${c.citizenMobileMasked}`}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium">{c.placeName ?? '—'}</p>
                        {c.placeNameMr && (
                          <p lang="mr" className="text-[11px] text-muted-foreground">
                            {c.placeNameMr}
                          </p>
                        )}
                      </td>
                      <td className="max-w-48 px-3 py-3 text-muted-foreground">
                        {c.departmentName}
                      </td>
                      <td className="px-3 py-3">
                        <StatusChip code={c.status} name={c.statusName} />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {c.isOpen && c.dueAt ? (
                          <span className="flex flex-col items-start gap-1">
                            <span className={c.isOverdue ? 'font-semibold text-critical' : ''}>
                              {relativeTime(c.dueAt, now)}
                            </span>
                            {c.isOverdue && <OverdueChip />}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {assignee ? (
                          <span className="flex items-center gap-2">
                            <span
                              className="flex size-6 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground"
                              aria-hidden
                            >
                              {assignee
                                .split(' ')
                                .map((w) => w[0])
                                .slice(0, 2)
                                .join('')}
                            </span>
                            {assignee}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <nav
            aria-label="Pages"
            className="flex items-center justify-end gap-2 border-t px-4 py-2 text-xs"
          >
            <span className="text-muted-foreground tabular-nums">
              Page {page + 1} of {pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={page === 0}
              onClick={() => set({ page: String(page - 1) })}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={page + 1 >= pages}
              onClick={() => set({ page: String(page + 1) })}
              aria-label="Next page"
            >
              <ChevronRight className="size-4" />
            </Button>
          </nav>
        )}
      </section>

      {creating && (
        <ComplaintFormDialog
          onClose={() => {
            setCreating(false)
            if (params.get('new')) set({})
          }}
          onSaved={(saved) => navigate(`/grievances/${saved.ticketNo}`)}
        />
      )}
    </div>
  )
}

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: MessageSquarePlus,
    title: 'Register',
    text: 'Walk-in, phone, WhatsApp or Janata Darbar. Pick the village and category.',
  },
  {
    icon: Send,
    title: 'Forward',
    text: 'The category picks the office and the due date. Send the letter and note the inward number.',
  },
  {
    icon: PhoneCall,
    title: 'Follow up and close',
    text: 'Log every call. Resolve with a remark, then tell the citizen and close.',
  },
]

function EmptyState({ onCreate }: { onCreate?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-6 px-6 py-12 text-center">
      <div className="relative flex size-20 items-center justify-center" aria-hidden>
        <span className="absolute inset-0 rounded-full bg-accent/10" />
        <span className="absolute inset-3 rounded-full bg-accent/20" />
        <MessageSquarePlus className="relative size-7 text-accent-foreground" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-lg font-semibold">No complaints registered yet</h2>
        <p className="text-sm text-muted-foreground">
          Every complaint gets a ticket number, a due date from its priority and a timeline, so
          nothing is lost between the office and the government department.
        </p>
      </div>
      <ol className="grid w-full max-w-3xl gap-3 text-left sm:grid-cols-3">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          return (
            <li key={step.title} className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-4">
              <span className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <Icon className="size-4 text-muted-foreground" aria-hidden />
                <span className="text-sm font-semibold">{step.title}</span>
              </span>
              <span className="text-xs text-muted-foreground">{step.text}</span>
            </li>
          )
        })}
      </ol>
      <Button onClick={onCreate} className={onCreate ? undefined : 'hidden'}>
        <MessageSquarePlus className="size-4 text-accent" aria-hidden /> Register the first
        complaint
      </Button>
    </div>
  )
}

function FilterSelect({
  id,
  label,
  className,
  children,
}: {
  id: string
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {children}
    </div>
  )
}

function Labeled({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-[11px] font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  )
}
