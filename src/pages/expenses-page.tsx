import { ChevronLeft, ChevronRight, HandCoins, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useId, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import {
  rupees,
  useExpenseMeta,
  useExpenseMutations,
  useExpenses,
  useExpenseSummary,
  type Expense,
  type ExpenseFilters,
  type ExpenseKind,
} from '@/api/expensesApi'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/form'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { StatTile } from '@/components/ui/stat-tile'
import { FieldShell, inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDate } from '@/lib/format'
import { useT, type MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50

const indiaToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)
const day = (iso: string | null | undefined) => (iso ? formatDate(`${iso}T00:00:00+05:30`) : '—')

const KIND_LABEL: Record<ExpenseKind, MessageKey> = {
  SPENT: 'expenses.spent',
  HANDED_OVER: 'expenses.handedOver',
}

/** Two or three choices as one row of buttons (Event | Election, Spent | Handed over) */
function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-lg border bg-muted/40 p-0.5"
    >
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-medium',
            value === key ? 'bg-card shadow-xs' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

/**
 * Expenses: money spent on an event or an election, and money handed over to someone (a karyakarta, an
 * organiser) for it. Totals per event and per election; click one to see its entries.
 */
export function ExpensesPage() {
  const t = useT()
  const { can } = usePermissions()
  const allowed = can('expenses.view')
  const canManage = can('expenses.manage')
  const searchId = useId()
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }
  const page = Number(get('page')) || 0
  const filters: ExpenseFilters = {
    search: get('search') || undefined,
    kind: (get('kind') || undefined) as ExpenseKind | undefined,
    event: Number(get('event')) || undefined,
    election: get('election') || undefined,
  }
  // Not asked for without the permission: the server would refuse and log it
  const summary = useExpenseSummary(filters, allowed)
  const list = useExpenses({ ...filters, page, pageSize: PAGE_SIZE }, allowed)
  const { remove } = useExpenseMutations()
  const [editing, setEditing] = useState<Expense | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Expense | null>(null)

  if (!allowed) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">{t('expenses.noAccess')}</p>
    )
  }

  const s = summary.data
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const filtered = Boolean(filters.search || filters.kind || filters.event || filters.election)
  const showing = filters.event
    ? (s?.byEvent.find((e) => e.id === filters.event)?.name ?? t('expenses.thisEvent'))
    : filters.election

  const onDelete = async (e: Expense) => {
    try {
      await remove.mutateAsync(e.id)
      toast.success(t('expenses.deleted'))
      setDeleting(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('ui.couldNotDelete'))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <Wallet className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('expenses.title')}</h1>
            <p className="text-sm text-muted-foreground">{t('expenses.subtitle')}</p>
          </div>
        </div>
        {canManage && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> {t('expenses.add')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile
          label={t('expenses.spent')}
          value={s ? rupees.format(s.spent) : '…'}
          icon={Wallet}
        />
        <StatTile
          label={t('expenses.handedOver')}
          value={s ? rupees.format(s.handedOver) : '…'}
          icon={HandCoins}
        />
        <StatTile
          label={showing ? t('expenses.totalFor', { name: showing }) : t('expenses.total')}
          value={s ? rupees.format(s.total) : '…'}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TotalsPanel
          title={t('expenses.byEvent')}
          empty={t('expenses.noEventMoney')}
          rows={(s?.byEvent ?? []).map((e) => ({ ...e, key: String(e.id) }))}
          active={filters.event ? String(filters.event) : ''}
          loading={summary.isPending}
          onPick={(key) => set({ event: key === get('event') ? null : key, election: null })}
        />
        <TotalsPanel
          title={t('expenses.byElection')}
          empty={t('expenses.noElectionMoney')}
          rows={(s?.byElection ?? []).map((e) => ({ ...e, key: e.name, date: null }))}
          active={filters.election ?? ''}
          loading={summary.isPending}
          onPick={(key) => set({ election: key === get('election') ? null : key, event: null })}
        />
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const value = new FormData(e.currentTarget).get('search')
          set({ search: String(value ?? '').trim() || null })
        }}
      >
        <label htmlFor={searchId} className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t('ui.search')}
          <input
            id={searchId}
            name="search"
            type="search"
            placeholder={t('expenses.searchHint')}
            defaultValue={get('search')}
            className={`${inputClass} w-64`}
          />
        </label>
        <Choice<'' | ExpenseKind>
          label={t('ui.show')}
          value={filters.kind ?? ''}
          options={[
            ['', t('ui.all')],
            ['SPENT', t('expenses.spent')],
            ['HANDED_OVER', t('expenses.handedOver')],
          ]}
          onChange={(kind) => set({ kind: kind || null })}
        />
        <Button type="submit" variant="outline">
          {t('ui.search')}
        </Button>
        {filtered && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => set({ search: null, kind: null, event: null, election: null })}
          >
            {t('ui.clear')}
            {showing ? ` (${showing})` : ''}
          </Button>
        )}
      </form>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="px-4 py-2.5 font-medium">{t('ui.date')}</th>
              <th className="px-4 py-2.5 font-medium">{t('expenses.for')}</th>
              <th className="px-4 py-2.5 font-medium">{t('expenses.type')}</th>
              <th className="px-4 py-2.5 font-medium">{t('expenses.paidOrHanded')}</th>
              <th className="px-4 py-2.5 text-right font-medium">{t('expenses.amount')}</th>
              {canManage && (
                <th className="px-4 py-2.5">
                  <span className="sr-only">{t('ui.actions')}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.isError ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
                  {t('expenses.loadError')} {list.error.message}
                </td>
              </tr>
            ) : list.data?.items.length ? (
              list.data.items.map((e) => (
                <tr key={e.id} className="align-top hover:bg-muted/50">
                  <td className="px-4 py-2.5 whitespace-nowrap">{day(e.date)}</td>
                  <td className="max-w-sm px-4 py-2.5">
                    <span className="text-xs text-muted-foreground">
                      {e.eventId ? t('expenses.event') : t('expenses.election')}
                    </span>
                    <p className="font-medium">{e.eventTitle ?? e.election}</p>
                    {e.note && <p className="text-xs text-muted-foreground">{e.note}</p>}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                        e.kind === 'HANDED_OVER' ? 'bg-warning/15' : 'bg-muted',
                      )}
                    >
                      {t(KIND_LABEL[e.kind])}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{e.person ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                    {rupees.format(e.amount)}
                  </td>
                  {canManage && (
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('expenses.editEntry', { date: day(e.date) })}
                        onClick={() => setEditing(e)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('expenses.deleteEntry', { date: day(e.date) })}
                        onClick={() => setDeleting(e)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  {list.isPending ? (
                    <Loader variant="inline" />
                  ) : filtered ? (
                    t('ui.nothingMatches')
                  ) : (
                    t('expenses.none')
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => set({ page: String(page - 1) })}
          >
            <ChevronLeft className="size-4" aria-hidden /> {t('ui.previous')}
          </Button>
          <span className="text-muted-foreground">{t('ui.page', { page: page + 1, pages })}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= pages}
            onClick={() => set({ page: String(page + 1) })}
          >
            {t('ui.next')} <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}

      {editing && (
        <ExpenseDialog
          expense={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        title={t('expenses.deleteTitle')}
        message={
          deleting
            ? t('expenses.deleteMessage', {
                amount: rupees.format(deleting.amount),
                kind: t(KIND_LABEL[deleting.kind]),
                name: deleting.eventTitle ?? deleting.election ?? '',
              })
            : ''
        }
        confirmLabel={t('ui.delete')}
        destructive
        busy={remove.isPending}
        onConfirm={() => deleting && void onDelete(deleting)}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}

interface TotalsRow {
  key: string
  name: string
  date: string | null
  spent: number
  handedOver: number
  total: number
}

function TotalsPanel({
  title,
  empty,
  rows,
  active,
  loading,
  onPick,
}: {
  title: string
  empty: string
  rows: TotalsRow[]
  active: string
  loading: boolean
  onPick: (key: string) => void
}) {
  const t = useT()
  return (
    <Panel title={title}>
      {loading ? (
        <Loader variant="inline" className="p-4" />
      ) : rows.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="max-h-72 divide-y overflow-y-auto">
          {rows.map((r) => (
            <li key={r.key}>
              <button
                type="button"
                aria-pressed={active === r.key}
                onClick={() => onPick(r.key)}
                className={cn(
                  'flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted/50',
                  active === r.key && 'bg-muted',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.date ? `${day(r.date)} · ` : ''}
                    {t('expenses.rowSpent', { amount: rupees.format(r.spent) })}
                    {r.handedOver > 0 &&
                      ` · ${t('expenses.rowHanded', { amount: rupees.format(r.handedOver) })}`}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{rupees.format(r.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

// ------------------------------------------------------------------ add / edit

function ExpenseDialog({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const t = useT()
  const meta = useExpenseMeta()
  const { save } = useExpenseMutations()
  const id = useId()
  const formId = `${id}-form`
  const [purpose, setPurpose] = useState<'EVENT' | 'ELECTION'>(
    expense?.election ? 'ELECTION' : 'EVENT',
  )
  const [form, setForm] = useState({
    kind: expense?.kind ?? ('SPENT' as ExpenseKind),
    eventId: expense?.eventId?.toString() ?? '',
    election: expense?.election ?? '',
    amount: expense?.amount?.toString() ?? '',
    date: expense?.date ?? indiaToday(),
    person: expense?.person ?? '',
    note: expense?.note ?? '',
  })
  type Form = typeof form
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const update = (changes: Partial<Form>) => {
    setForm((f) => ({ ...f, ...changes }))
    setErrors((e) => {
      const rest = { ...e }
      for (const k of Object.keys(changes)) delete rest[k as keyof Form]
      return rest
    })
  }
  const handedOver = form.kind === 'HANDED_OVER'
  // The event being edited may be older than the list's six months: keep it choosable
  const events = meta.data?.events ?? []
  const eventOptions =
    expense?.eventId && !events.some((e) => e.value === expense.eventId)
      ? [
          {
            value: expense.eventId,
            label: expense.eventTitle ?? t('expenses.event'),
            date: expense.eventDate ?? '',
          },
          ...events,
        ]
      : events

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const found: typeof errors = {}
    if (purpose === 'EVENT' && !form.eventId) found.eventId = t('expenses.chooseEvent')
    if (purpose === 'ELECTION' && !form.election.trim()) found.election = t('expenses.nameElection')
    if (!(Number(form.amount) > 0)) found.amount = t('expenses.enterAmount')
    if (!form.date) found.date = t('expenses.enterDate')
    if (handedOver && !form.person.trim()) found.person = t('expenses.whoReceived')
    setErrors(found)
    if (Object.keys(found).length) return
    setError(null)
    try {
      await save.mutateAsync({
        id: expense?.id,
        body: {
          kind: form.kind,
          eventId: purpose === 'EVENT' ? Number(form.eventId) : null,
          election: purpose === 'ELECTION' ? form.election.trim() : null,
          amount: Number(form.amount),
          date: form.date,
          person: form.person.trim() || null,
          note: form.note.trim() || null,
        },
      })
      toast.success(expense ? t('expenses.updated') : t('expenses.added'))
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('ui.couldNotSave'))
    }
  }

  return (
    <Dialog
      open
      size="md"
      onClose={onClose}
      title={expense ? t('expenses.editTitle') : t('expenses.add')}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('ui.cancel')}
          </Button>
          <Button type="submit" form={formId} size="sm" loading={save.isPending}>
            {save.isPending ? t('ui.saving') : t('ui.save')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(ev) => void submit(ev)}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormError>{error}</FormError>
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium">{t('expenses.for')}</span>
            <Choice
              label={t('expenses.for')}
              value={purpose}
              options={[
                ['EVENT', t('expenses.event')],
                ['ELECTION', t('expenses.election')],
              ]}
              onChange={setPurpose}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium">{t('expenses.type')}</span>
            <Choice
              label={t('expenses.type')}
              value={form.kind}
              options={[
                ['SPENT', t('expenses.spent')],
                ['HANDED_OVER', t('expenses.handedOver')],
              ]}
              onChange={(kind) => update({ kind })}
            />
          </div>
        </div>

        {purpose === 'EVENT' ? (
          <FieldShell
            id={`${id}-eventId`}
            label={t('expenses.event')}
            required
            error={errors.eventId}
            help={meta.isSuccess && !eventOptions.length ? t('expenses.noEvents') : undefined}
          >
            <select
              id={`${id}-eventId`}
              className={inputClass}
              value={form.eventId}
              aria-invalid={Boolean(errors.eventId) || undefined}
              onChange={(e) => update({ eventId: e.target.value })}
            >
              <option value="">{meta.isPending ? t('ui.loading') : t('ui.select')}</option>
              {eventOptions.map((ev) => (
                <option key={ev.value} value={ev.value}>
                  {ev.label}
                  {ev.date ? ` (${day(ev.date)})` : ''}
                </option>
              ))}
            </select>
          </FieldShell>
        ) : (
          <FieldShell
            id={`${id}-election`}
            label={t('expenses.election')}
            required
            error={errors.election}
            help={t('expenses.electionHelp')}
          >
            <input
              id={`${id}-election`}
              className={inputClass}
              list={`${id}-elections`}
              maxLength={100}
              placeholder="Vidhan Sabha 2029"
              value={form.election}
              aria-invalid={Boolean(errors.election) || undefined}
              onChange={(e) => update({ election: e.target.value })}
            />
            <datalist id={`${id}-elections`}>
              {meta.data?.elections.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </datalist>
          </FieldShell>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FieldShell
            id={`${id}-amount`}
            label={t('expenses.amountRs')}
            required
            error={errors.amount}
          >
            <input
              id={`${id}-amount`}
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              className={inputClass}
              value={form.amount}
              aria-invalid={Boolean(errors.amount) || undefined}
              onChange={(e) => update({ amount: e.target.value })}
            />
          </FieldShell>
          <FieldShell id={`${id}-date`} label={t('ui.date')} required error={errors.date}>
            <input
              id={`${id}-date`}
              type="date"
              max={indiaToday()}
              className={inputClass}
              value={form.date}
              onChange={(e) => update({ date: e.target.value })}
            />
          </FieldShell>
        </div>
        <FieldShell
          id={`${id}-person`}
          label={handedOver ? t('expenses.handedTo') : t('expenses.paidTo')}
          required={handedOver}
          error={errors.person}
          help={handedOver ? t('expenses.handedHelp') : t('ui.optional')}
        >
          <input
            id={`${id}-person`}
            className={inputClass}
            maxLength={150}
            value={form.person}
            aria-invalid={Boolean(errors.person) || undefined}
            onChange={(e) => update({ person: e.target.value })}
          />
        </FieldShell>
        <FieldShell id={`${id}-note`} label={t('ui.note')} help={t('expenses.noteHelp')}>
          <input
            id={`${id}-note`}
            className={inputClass}
            maxLength={300}
            value={form.note}
            onChange={(e) => update({ note: e.target.value })}
          />
        </FieldShell>
      </form>
    </Dialog>
  )
}
