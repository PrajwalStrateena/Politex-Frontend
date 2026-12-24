import { Eraser, Lock, RefreshCw, Save } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import {
  privacyService,
  usePrivacyContact,
  usePrivacyMutations,
  usePrivacySettings,
  type EraseCandidate,
  type EraseTarget,
  type PrivacySettings,
} from '@/api/privacyApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { FieldShell, inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDateTime } from '@/lib/format'

/**
 * Privacy administration: the privacy contact, how long citizen details are kept after a complaint is
 * closed, and deleting a citizen's details when they ask (administrators). Everyone else sees the privacy contact.
 */
export function PrivacyPage() {
  const { can } = usePermissions()
  const allowed = can('users.manage')
  const settings = usePrivacySettings(allowed)

  if (!allowed) return <ContactOnly />

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <Lock className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Privacy</h1>
          <p className="text-sm text-muted-foreground">
            Who handles privacy requests, how long citizen details are kept, and deleting them on
            request. Every change is in the{' '}
            <Link to="/audit" className="underline underline-offset-2">
              audit log
            </Link>
            .
          </p>
        </div>
      </div>
      {settings.isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : settings.isError ? (
        <p role="alert" className="text-sm text-critical">
          {settings.error.message}
        </p>
      ) : (
        <SettingsForm key={JSON.stringify(settings.data)} initial={settings.data} />
      )}
      <EraseCard />
    </div>
  )
}

/** Everyone else: whom to call about citizen data or a suspected leak */
function ContactOnly() {
  const contact = usePrivacyContact()
  const c = contact.data
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Privacy</h1>
      <Card title="Privacy contact">
        {contact.isPending ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : c?.name ? (
          <p className="text-sm">
            Questions about citizen data, a citizen asking for their details to be removed, or a
            suspected leak (a lost phone, an unknown sign-in): contact{' '}
            <span className="font-semibold">{c.name}</span>
            {c.phone && (
              <>
                {' '}
                at{' '}
                <a href={`tel:${c.phone}`} className="underline underline-offset-2">
                  {c.phone}
                </a>
              </>
            )}
            {c.email && (
              <>
                {' '}
                or{' '}
                <a href={`mailto:${c.email}`} className="underline underline-offset-2">
                  {c.email}
                </a>
              </>
            )}
            .
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            No privacy contact has been named yet. Ask the office coordinator.
          </p>
        )}
      </Card>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-card sm:p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
      {help && <span className="text-xs font-normal text-muted-foreground">{help}</span>}
    </label>
  )
}

function SettingsForm({ initial }: { initial: PrivacySettings }) {
  const [form, setForm] = useState(initial)
  const [days, setDays] = useState(initial.retentionClosedDays?.toString() ?? '')
  const { save, runRetention } = usePrivacyMutations()
  const set = (k: keyof PrivacySettings) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value || null })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const n = days.trim() === '' ? null : Number(days)
    if (n !== null && (!Number.isInteger(n) || n < 30 || n > 3650)) {
      toast.error('Keep details for 30 to 3,650 days, or leave it empty')
      return
    }
    try {
      await save.mutateAsync({ ...form, retentionClosedDays: n })
      toast.success('Privacy settings saved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save')
    }
  }

  const runNow = async () => {
    try {
      const r = await runRetention.mutateAsync()
      toast.success(
        r.days === null
          ? 'Retention is off: nothing removed'
          : `${r.anonymised} complaint${r.anonymised === 1 ? '' : 's'} cleaned`,
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not run')
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <Card title="Privacy contact">
        <p className="-mt-2 text-sm text-muted-foreground">
          The person citizens and staff contact about their data, and who is told first if data
          leaks. Shown to every signed-in user.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Name">
            <input
              value={form.contactName ?? ''}
              onChange={set('contactName')}
              className={inputClass}
            />
          </Field>
          <Field label="Phone">
            <input
              value={form.contactPhone ?? ''}
              onChange={set('contactPhone')}
              inputMode="tel"
              className={inputClass}
            />
          </Field>
          <Field label="E-mail">
            <input
              type="email"
              value={form.contactEmail ?? ''}
              onChange={set('contactEmail')}
              className={inputClass}
            />
          </Field>
        </div>
      </Card>

      <Card title="How long citizen details are kept">
        <div className="grid gap-3 md:grid-cols-2">
          <Field
            label="Days after a complaint is closed"
            help="Then the name, mobile, address, attachments and the imported register row are removed; the complaint stays for the counts. Empty = kept until the office agrees a period. Checked every night."
          >
            <input
              value={days}
              onChange={(e) => setDays(e.target.value)}
              inputMode="numeric"
              placeholder="Not set"
              className={inputClass}
            />
          </Field>
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              disabled={runRetention.isPending || initial.retentionClosedDays === null}
              onClick={() => void runNow()}
            >
              <RefreshCw className="size-4" aria-hidden /> Apply now
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          <Save className="size-4" aria-hidden /> {save.isPending ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </form>
  )
}

/** A citizen asks for their details to be deleted: find their complaints, check, then erase. */
function EraseCard() {
  const ids = { by: useId(), value: useId(), reason: useId() }
  const [by, setBy] = useState<'mobile' | 'ticket'>('mobile')
  const [value, setValue] = useState('')
  const [found, setFound] = useState<{ target: EraseTarget; items: EraseCandidate[] } | null>(null)
  const [reason, setReason] = useState('')
  const [looking, setLooking] = useState(false)
  const { erase } = usePrivacyMutations()

  const find = async (e: FormEvent) => {
    e.preventDefault()
    const target = { [by]: value.trim() } as EraseTarget
    setLooking(true)
    try {
      setFound({ target, items: (await privacyService.erasePreview(target)).items })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Not found')
    } finally {
      setLooking(false)
    }
  }

  const confirm = async () => {
    if (!found) return
    try {
      const r = await erase.mutateAsync({ ...found.target, reason: reason.trim() })
      toast.success(
        `Citizen details removed from ${r.erased} complaint${r.erased === 1 ? '' : 's'}`,
      )
      setFound(null)
      setValue('')
      setReason('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not erase')
    }
  }

  const pending = found?.items.filter((i) => !i.anonymisedAt) ?? []

  return (
    <Card title="Delete a citizen's details on request">
      <p className="-mt-2 text-sm text-muted-foreground">
        Removes the name, mobile, address, attachments and imported register rows from every
        complaint found, and numbers and the name written in the complaint text. The complaints
        themselves stay. This cannot be undone.
      </p>
      <form onSubmit={(e) => void find(e)} className="flex flex-wrap items-end gap-3">
        <label htmlFor={ids.by} className="flex flex-col gap-1 text-sm font-medium">
          Find by
          <select
            id={ids.by}
            value={by}
            onChange={(e) => setBy(e.target.value as 'mobile' | 'ticket')}
            className={inputClass}
          >
            <option value="mobile">Mobile number (all their complaints)</option>
            <option value="ticket">One ticket</option>
          </select>
        </label>
        <label htmlFor={ids.value} className="flex flex-1 flex-col gap-1 text-sm font-medium">
          {by === 'mobile' ? 'Mobile number' : 'Ticket'}
          <input
            id={ids.value}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={by === 'mobile' ? '98220 12345' : 'CMP-0001'}
            className={inputClass}
          />
        </label>
        <Button type="submit" variant="outline" disabled={looking || value.trim() === ''}>
          {looking ? 'Finding…' : 'Find complaints'}
        </Button>
      </form>

      <Dialog
        open={found !== null}
        onClose={() => setFound(null)}
        title="Delete this citizen's details?"
        description={`${found?.items.length ?? 0} complaint(s) found. ${pending.length} still hold citizen details.`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setFound(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={pending.length === 0 || reason.trim().length < 5 || erase.isPending}
              onClick={() => void confirm()}
            >
              <Eraser className="size-4" aria-hidden />
              {erase.isPending ? 'Deleting…' : `Delete from ${pending.length}`}
            </Button>
          </>
        }
      >
        <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto text-sm">
          {found?.items.map((i) => (
            <li key={i.ticketNo} className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono text-xs">{i.ticketNo}</span>
              <span>{i.categoryName}</span>
              <span className="text-xs text-muted-foreground">
                {i.placeName} · {formatDateTime(i.receivedAt)} · {i.statusName}
              </span>
              {i.anonymisedAt && <span className="text-xs text-good">already removed</span>}
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <FieldShell
            id={ids.reason}
            label="How the citizen asked"
            required
            help="Kept in the audit log. At least 5 characters."
          >
            <input
              id={ids.reason}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Asked in person at the office, 18 Dec"
              className={inputClass}
            />
          </FieldShell>
        </div>
      </Dialog>
    </Card>
  )
}
