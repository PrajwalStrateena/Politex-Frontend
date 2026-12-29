import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { aiService, useAiStatus } from '@/api/aiApi'
import { usePermissions } from '@/api/authApi'
import {
  EVENT_STATUS_LABEL,
  useEventMutations,
  useEvents,
  useEventSummary,
  useEventTypes,
  type EventInput,
  type EventStatus,
  type PolitexEvent,
} from '@/api/eventsApi'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/form'
import { Loader } from '@/components/ui/loader'
import { AiDraftDialog } from '@/features/ai/components/ai-draft-dialog'
import { useNow } from '@/hooks/use-now'
import { PlaceSelect } from '@/features/grievances/components/place-select'
import { FieldShell, inputClass } from '@/features/masters/components/master-form-dialog'
import { toIstInput } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const DAY_MS = 86_400_000
const IST_OFFSET_MS = 330 * 60_000
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const indiaToday = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10)
/** The India date (YYYY-MM-DD) of a UTC timestamp */
const istDay = (iso: string) =>
  new Date(new Date(iso).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10)

const time = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
})
// Day keys are dates at UTC midnight, so these format in UTC
const monthTitle = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const dayTitle = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

/** Monday-first weeks covering the month: 5 or 6 rows of YYYY-MM-DD */
function monthGrid(month: string) {
  const first = new Date(`${month}-01T00:00:00Z`)
  const offset = (first.getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  const start = first.getTime() - offset * DAY_MS
  return Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) =>
    new Date(start + i * DAY_MS).toISOString().slice(0, 10),
  )
}

function shiftMonth(month: string, by: number) {
  const d = new Date(`${month}-01T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + by)
  return d.toISOString().slice(0, 7)
}

const STATUS_STYLE: Record<EventStatus, string> = {
  INVITED: 'border-warning/50 bg-warning/15 text-foreground',
  ACCEPTED: 'border-primary/40 bg-primary/12 text-foreground',
  ATTENDED: 'border-good/40 bg-good/15 text-foreground',
  DECLINED: 'border-border bg-muted text-muted-foreground line-through',
  CANCELLED: 'border-border bg-muted text-muted-foreground line-through',
}
const STATUS_DOT: Record<EventStatus, string> = {
  INVITED: 'bg-warning',
  ACCEPTED: 'bg-primary',
  ATTENDED: 'bg-good',
  DECLINED: 'bg-muted-foreground/50',
  CANCELLED: 'bg-muted-foreground/50',
}
const active = (e: PolitexEvent) => e.status === 'INVITED' || e.status === 'ACCEPTED'

/** Events on the same day whose times overlap (an event without an end counts as one hour) */
function clashes(events: PolitexEvent[]) {
  const span = (e: PolitexEvent) => {
    const start = new Date(e.startsAt).getTime()
    return [start, e.endsAt ? new Date(e.endsAt).getTime() : start + 3_600_000] as const
  }
  const found = new Map<number, string[]>()
  const live = events.filter(active)
  for (const a of live)
    for (const b of live) {
      if (a.id === b.id) continue
      const [as, ae] = span(a)
      const [bs, be] = span(b)
      if (as < be && bs < ae) found.set(a.id, [...(found.get(a.id) ?? []), b.title])
    }
  return found
}

/**
 * Events: functions the MLA is invited to or attends, on a month calendar. Each day shows its events with
 * the time; pick a day to see them in full, accept or decline an invitation, or add one.
 */
export function EventsPage() {
  const { can } = usePermissions()
  const canView = can('events.view')
  const canManage = can('events.manage')
  const { language } = useLanguage()
  const ids = { search: useId(), status: useId() }
  const [params, setParams] = useSearchParams()
  // Once a minute is enough for "today" and "has it started"
  const now = useNow(60_000)
  const today = new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10)
  const selected = params.get('date') || today
  const month = params.get('month') || selected.slice(0, 7)
  const highlight = Number(params.get('event')) || null
  const status = params.get('status') ?? ''
  const search = params.get('search') ?? ''
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace: true })
  }

  const grid = monthGrid(month)
  const range = {
    from: grid[0]!,
    to: grid[grid.length - 1]!,
    status: status || undefined,
    search: search || undefined,
  }
  const events = useEvents(range, canView)
  const summary = useEventSummary(canView)
  const { setStatus, remove } = useEventMutations()
  const [editing, setEditing] = useState<PolitexEvent | 'new' | null>(null)
  const [deleting, setDeleting] = useState<PolitexEvent | null>(null)
  const [drafting, setDrafting] = useState<{
    event: PolitexEvent
    kind: 'wishes' | 'thanks'
  } | null>(null)
  const ai = useAiStatus()

  const byDay = new Map<string, PolitexEvent[]>()
  for (const e of events.data?.items ?? []) {
    const key = istDay(e.startsAt)
    byDay.set(key, [...(byDay.get(key) ?? []), e])
  }
  const dayEvents = byDay.get(selected) ?? []
  const dayClashes = clashes(dayEvents)

  // Opened from a notification: bring that event into view
  useEffect(() => {
    if (highlight && events.data)
      document
        .getElementById(`event-${highlight}`)
        ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [highlight, events.data])

  if (!canView)
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Your role does not allow seeing the MLA&apos;s events. Ask the office coordinator.
      </p>
    )

  const changeStatus = async (e: PolitexEvent, next: EventStatus) => {
    try {
      await setStatus.mutateAsync({ id: e.id, status: next })
      toast.success(`${e.title}: ${EVENT_STATUS_LABEL[next]}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not change it')
    }
  }

  const onDelete = async (e: PolitexEvent) => {
    try {
      await remove.mutateAsync(e.id)
      toast.success('Event deleted')
      setDeleting(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete')
    }
  }

  const s = summary.data
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <CalendarDays className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Events</h1>
            <p className="text-sm text-muted-foreground">
              {s
                ? `${s.pending} invitations awaiting reply · ${s.today} today · ${s.nextWeek} in the next 7 days`
                : 'Invitations and functions on the calendar'}
            </p>
          </div>
        </div>
        {canManage && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> Add event / invitation
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => set({ month: shiftMonth(month, -1) })}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => set({ month: shiftMonth(month, 1) })}
          >
            <ChevronRight className="size-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => set({ month: null, date: null, event: null })}
            disabled={month === today.slice(0, 7) && selected === today}
          >
            Today
          </Button>
          <h2 className="ml-2 text-lg font-semibold" aria-live="polite">
            {monthTitle.format(new Date(`${month}-01T00:00:00Z`))}
          </h2>
        </div>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const value = new FormData(e.currentTarget).get('search')
            set({ search: String(value ?? '').trim() || null })
          }}
        >
          <label htmlFor={ids.status} className="flex flex-col gap-1 text-xs text-muted-foreground">
            Show
            <select
              id={ids.status}
              className={`${inputClass} w-48`}
              value={status}
              onChange={(e) => set({ status: e.target.value || null })}
            >
              <option value="">Every event</option>
              {(Object.keys(EVENT_STATUS_LABEL) as EventStatus[]).map((k) => (
                <option key={k} value={k}>
                  {EVENT_STATUS_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={ids.search} className="flex flex-col gap-1 text-xs text-muted-foreground">
            Search
            <input
              id={ids.search}
              type="search"
              name="search"
              placeholder="Title, venue, who invited"
              className={`${inputClass} w-56`}
              defaultValue={search}
            />
          </label>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* ------------------------------------------------------------ month */}
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {grid.map((day) => {
              const list = byDay.get(day) ?? []
              const outside = day.slice(0, 7) !== month
              const isToday = day === today
              const isSelected = day === selected
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${dayTitle.format(new Date(`${day}T00:00:00Z`))}, ${list.length === 1 ? '1 event' : `${list.length} events`}`}
                  onClick={() => set({ date: day, month: day.slice(0, 7), event: null })}
                  className={cn(
                    'flex min-h-16 flex-col gap-1 border-r border-b p-1 text-left align-top last:border-r-0 hover:bg-muted/50 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none sm:min-h-24 sm:p-1.5 [&:nth-child(7n)]:border-r-0',
                    outside && 'bg-muted/30 text-muted-foreground',
                    isSelected && 'bg-primary/8 ring-2 ring-primary/60 ring-inset',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                      isToday && 'bg-primary font-semibold text-primary-foreground',
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {/* Phones: a dot per event; wider screens: time and title */}
                  <span className="flex flex-wrap gap-0.5 sm:hidden">
                    {list.slice(0, 4).map((e) => (
                      <span
                        key={e.id}
                        className={cn('size-1.5 rounded-full', STATUS_DOT[e.status])}
                      />
                    ))}
                  </span>
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {list.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        title={`${time.format(new Date(e.startsAt))} ${e.title} – ${EVENT_STATUS_LABEL[e.status]}`}
                        className={cn(
                          'truncate rounded border px-1 py-px text-[11px] leading-tight',
                          STATUS_STYLE[e.status],
                        )}
                      >
                        <span className="font-medium tabular-nums">
                          {time.format(new Date(e.startsAt))}
                        </span>{' '}
                        {e.title}
                      </span>
                    ))}
                    {list.length > 3 && (
                      <span className="text-[11px] text-muted-foreground">
                        +{list.length - 3} more
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t px-3 py-2 text-[11px] text-muted-foreground">
            {(Object.keys(EVENT_STATUS_LABEL) as EventStatus[]).map((k) => (
              <span key={k} className="flex items-center gap-1.5">
                <span className={cn('size-2 rounded-full', STATUS_DOT[k])} aria-hidden />
                {EVENT_STATUS_LABEL[k]}
              </span>
            ))}
            {events.isFetching && <span className="ml-auto">Updating…</span>}
          </div>
        </div>

        {/* ------------------------------------------------------------ the day */}
        <section aria-labelledby="day-title" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="day-title" className="font-semibold">
              {dayTitle.format(new Date(`${selected}T00:00:00Z`))}
              {selected === today && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">Today</span>
              )}
            </h2>
            {canManage && (
              <Button variant="outline" size="sm" onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden /> Add
              </Button>
            )}
          </div>
          {events.isError ? (
            <p className="rounded-xl border bg-card p-4 text-sm">
              Could not load events. {events.error.message}
            </p>
          ) : dayEvents.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              {events.isPending ? <Loader variant="inline" /> : 'No events on this day.'}
            </p>
          ) : (
            dayEvents.map((e) => (
              <article
                key={e.id}
                id={`event-${e.id}`}
                className={cn(
                  'flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-card',
                  e.id === highlight && 'ring-2 ring-accent',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {(language === 'mr' && e.typeNameMr) || e.typeName}
                    </p>
                    <h3
                      className={cn(
                        'font-semibold',
                        !active(e) &&
                          e.status !== 'ATTENDED' &&
                          'text-muted-foreground line-through',
                      )}
                    >
                      {e.title}
                    </h3>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap',
                      STATUS_STYLE[e.status],
                      'no-underline',
                    )}
                  >
                    {EVENT_STATUS_LABEL[e.status]}
                  </span>
                </div>
                <p className="flex items-center gap-1.5 text-sm">
                  <Clock className="size-3.5 text-muted-foreground" aria-hidden />
                  <span className="tabular-nums">
                    {time.format(new Date(e.startsAt))}
                    {e.endsAt && ` – ${time.format(new Date(e.endsAt))}`}
                  </span>
                </p>
                {(e.venue || e.place) && (
                  <p className="flex items-start gap-1.5 text-sm">
                    <MapPin
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <span>
                      {e.venue}
                      {e.place && (
                        <span
                          className={e.venue ? 'block text-xs text-muted-foreground' : undefined}
                        >
                          {(language === 'mr' && e.placeMr) || e.place}
                        </span>
                      )}
                    </span>
                  </p>
                )}
                {e.inviterName && (
                  <p className="flex items-start gap-1.5 text-sm">
                    <UserRound
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <span>
                      Invited by {e.inviterName}
                      {e.inviterOrg && (
                        <span className="text-muted-foreground"> · {e.inviterOrg}</span>
                      )}
                      {e.inviterMobile && (
                        <span className="block font-mono text-xs tabular-nums">
                          {e.inviterMobile}
                        </span>
                      )}
                    </span>
                  </p>
                )}
                {e.notes && <p className="text-xs text-muted-foreground">{e.notes}</p>}
                {dayClashes.has(e.id) && (
                  <p className="flex items-start gap-1.5 rounded-md bg-warning/15 px-2 py-1 text-xs">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                    Same time as {dayClashes.get(e.id)!.join(', ')}
                  </p>
                )}
                {ai.data?.available && e.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDrafting({ event: e, kind: 'wishes' })}
                    >
                      <Sparkles className="size-4 text-accent" aria-hidden /> Write wishes
                    </Button>
                    {e.inviterName && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDrafting({ event: e, kind: 'thanks' })}
                      >
                        <Sparkles className="size-4 text-accent" aria-hidden /> Thank for invitation
                      </Button>
                    )}
                  </div>
                )}
                {canManage && (
                  <div className="flex flex-wrap items-center gap-1 border-t pt-2">
                    {e.status === 'INVITED' && (
                      <>
                        <Button size="sm" onClick={() => void changeStatus(e, 'ACCEPTED')}>
                          <Check className="size-4" aria-hidden /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void changeStatus(e, 'DECLINED')}
                        >
                          <X className="size-4" aria-hidden /> Decline
                        </Button>
                      </>
                    )}
                    {e.status === 'ACCEPTED' && new Date(e.startsAt) <= now && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void changeStatus(e, 'ATTENDED')}
                      >
                        <Check className="size-4" aria-hidden /> Mark attended
                      </Button>
                    )}
                    <span className="ml-auto flex">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${e.title}`}
                        onClick={() => setEditing(e)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${e.title}`}
                        onClick={() => setDeleting(e)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </span>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      </div>

      {editing && (
        <EventDialog
          event={editing === 'new' ? null : editing}
          day={selected}
          onClose={() => setEditing(null)}
          onSaved={(day) => set({ date: day, month: day.slice(0, 7) })}
        />
      )}
      {drafting && (
        <AiDraftDialog
          title={
            drafting.kind === 'wishes'
              ? `Wishes · ${drafting.event.title}`
              : `Thanks for the invitation · ${drafting.event.title}`
          }
          description={
            drafting.event.inviterName
              ? `For ${drafting.event.inviterName}. Their name is added here, it is not sent to the AI.`
              : undefined
          }
          run={(language) => aiService.eventMessage(drafting.event.id, drafting.kind, language)}
          share
          onClose={() => setDrafting(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete event?"
        message={`"${deleting?.title ?? ''}" will be removed from the calendar permanently.`}
        confirmLabel="Delete"
        destructive
        busy={remove.isPending}
        onConfirm={() => deleting && void onDelete(deleting)}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}

// ------------------------------------------------------------------ add / edit

type EventForm = {
  type: string
  startsAt: string
  inviterName: string
  inviterMobile: string
  geoId: string
}

/**
 * Add or edit an event: which event, when, and who invited (name, mobile, village). Editing keeps what the
 * form does not show (status, reminder…); the title is named by the API from the event and who invited.
 */
function EventDialog({
  event,
  day,
  onClose,
  onSaved,
}: {
  event: PolitexEvent | null
  day: string
  onClose: () => void
  onSaved: (day: string) => void
}) {
  const { language } = useLanguage()
  const types = useEventTypes()
  const { save } = useEventMutations()
  const id = useId()
  const formId = `${id}-form`
  const masked = Boolean(event?.inviterMobile?.startsWith('*'))
  const [form, setForm] = useState<EventForm>({
    type: event?.type ?? '',
    startsAt: event ? toIstInput(event.startsAt) : `${day}T18:00`,
    inviterName: event?.inviterName ?? '',
    // The API returns the full number only to some roles; a masked one starts blank and is kept if left blank
    inviterMobile: event?.inviterMobile && !masked ? event.inviterMobile : '',
    geoId: event?.geoId ?? '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof EventForm, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const update = (changes: Partial<EventForm>) => {
    setForm((f) => ({ ...f, ...changes }))
    setErrors((e) => {
      const rest = { ...e }
      for (const k of Object.keys(changes)) delete rest[k as keyof EventForm]
      return rest
    })
  }
  const a11y = (key: keyof EventForm) => ({
    id: `${id}-${key}`,
    'aria-invalid': Boolean(errors[key]) || undefined,
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const mobile = form.inviterMobile.trim()
    const found: typeof errors = {}
    if (!form.type) found.type = 'Choose the event'
    if (!form.startsAt) found.startsAt = 'Enter the date and time'
    if (form.inviterName.trim().length < 2) found.inviterName = 'Enter the name'
    if (!mobile && !masked) found.inviterMobile = 'Enter the mobile number'
    else if (mobile && !/^\D*(\d\D*){10,12}$/.test(mobile))
      found.inviterMobile = 'Enter a 10-digit mobile number'
    setErrors(found)
    if (Object.keys(found).length) return
    const body: EventInput = {
      type: form.type,
      startsAt: form.startsAt,
      inviterName: form.inviterName.trim(),
      geoId: form.geoId || null,
      // Not on the form: kept from the saved event, or the defaults for a new one
      status: event?.status ?? 'INVITED',
      remindMinutes: event?.remindMinutes ?? 60,
      endsAt: event?.endsAt ? toIstInput(event.endsAt) : null,
      venue: event?.venue ?? null,
      inviterOrg: event?.inviterOrg ?? null,
      invitedOn: event ? event.invitedOn : indiaToday(),
      notes: event?.notes ?? null,
    }
    // Left out = keep the saved number (masked ones)
    if (!(masked && !mobile)) body.inviterMobile = mobile
    setError(null)
    try {
      await save.mutateAsync({ id: event?.id, body })
      toast.success(event ? 'Event updated' : 'Event added to the calendar')
      onSaved(form.startsAt.slice(0, 10))
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={event ? `Edit ${event.title}` : 'Add event'}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={save.isPending}
            type="submit"
            form={formId}
            size="sm"
            disabled={save.isPending}
          >
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldShell id={`${id}-type`} label="Event" required error={errors.type}>
            <select
              {...a11y('type')}
              className={inputClass}
              value={form.type}
              onChange={(e) => update({ type: e.target.value })}
            >
              <option value="">Select…</option>
              {types.data?.types.map((t) => (
                <option key={t.value} value={t.value}>
                  {(language === 'mr' && t.labelMr) || t.label}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell id={`${id}-startsAt`} label="Event date" required error={errors.startsAt}>
            <input
              {...a11y('startsAt')}
              type="datetime-local"
              className={inputClass}
              value={form.startsAt}
              onChange={(e) => update({ startsAt: e.target.value })}
            />
          </FieldShell>
          <FieldShell id={`${id}-inviterName`} label="Name" required error={errors.inviterName}>
            <input
              {...a11y('inviterName')}
              className={inputClass}
              maxLength={120}
              value={form.inviterName}
              onChange={(e) => update({ inviterName: e.target.value })}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-inviterMobile`}
            label="Mobile"
            required
            error={errors.inviterMobile}
            help={
              masked
                ? `The saved number ending ${event!.inviterMobile!.slice(-4)} is kept if left blank.`
                : undefined
            }
          >
            <input
              {...a11y('inviterMobile')}
              type="tel"
              className={inputClass}
              maxLength={20}
              value={form.inviterMobile}
              onChange={(e) => update({ inviterMobile: e.target.value })}
            />
          </FieldShell>
          <FieldShell id={`${id}-geoId`} label="Village" wide>
            <PlaceSelect
              {...a11y('geoId')}
              placeholder="Select village or ward…"
              value={form.geoId}
              onChange={(e) => update({ geoId: e.target.value })}
            />
          </FieldShell>
        </div>
        <FormError>{error}</FormError>
      </form>
    </Dialog>
  )
}
