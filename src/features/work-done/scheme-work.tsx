import { ClipboardPaste, Landmark, Plus, Trash2, UsersRound, X } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import {
  useSchemeMutations,
  useSchemeWork,
  useWorkTypes,
  type Beneficiary,
  type SchemeWork,
} from '@/api/workDoneApi'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/form'
import { PlaceSelect } from '@/features/grievances/components/place-select'
import { FieldShell, inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDate, number } from '@/lib/format'
import { useLanguage, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { parsePeople } from './parse-people'

const indiaToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)
const MAX_PEOPLE = 500

// ------------------------------------------------------------------ the strip above the list

/**
 * Scheme work: one piece of work that helped many people (houses sanctioned, forms approved at a camp…). Each
 * card shows how many people it helped; clicking one lists them below.
 */
export function SchemeStrip({
  active,
  onPick,
  canDelete,
}: {
  active: number | null
  onPick: (scheme: SchemeWork | null) => void
  canDelete: boolean
}) {
  const t = useT()
  const { language } = useLanguage()
  const schemes = useSchemeWork()
  const { remove } = useSchemeMutations()
  const [deleting, setDeleting] = useState<SchemeWork | null>(null)
  const items = schemes.data?.items ?? []
  if (!items.length) return null
  const people = items.reduce((n, s) => n + s.people, 0)

  return (
    <section aria-label={t('scheme.section')} className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <h2 className="text-sm font-semibold">{t('scheme.section')}</h2>
        <span className="text-xs text-muted-foreground">
          {t('scheme.summary', { count: items.length, people: number.format(people) })}
        </span>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((s) => {
          const on = active === s.id
          return (
            <li key={s.id} className="group relative">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(on ? null : s)}
                className={cn(
                  'flex h-full w-full items-start gap-3 rounded-xl border bg-card p-3.5 pr-10 text-left shadow-card transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none',
                  on ? 'border-primary ring-1 ring-primary/30' : 'hover:border-foreground/25',
                )}
              >
                <span
                  className={cn(
                    'flex size-10 shrink-0 flex-col items-center justify-center rounded-lg leading-none',
                    on ? 'bg-primary text-primary-foreground' : 'bg-muted',
                  )}
                >
                  <span className="text-sm font-bold tabular-nums">{s.people}</span>
                  <span className="text-[9px] uppercase opacity-70">{t('scheme.people')}</span>
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-semibold">{s.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {(language === 'mr' && s.placeMr) || s.place}
                    {s.villages > 1 &&
                      ` ${t('scheme.moreVillages', { count: s.villages - 1 })}`} ·{' '}
                    {formatDate(`${s.date}T00:00:00+05:30`)}
                  </span>
                </span>
              </button>
              {canDelete && (
                <button
                  type="button"
                  aria-label={t('scheme.delete', { title: s.title })}
                  title={t('scheme.deleteTip')}
                  onClick={() => setDeleting(s)}
                  className="absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-critical focus-visible:opacity-100"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={deleting !== null}
        title={t('scheme.deleteTitle')}
        message={
          deleting
            ? t('scheme.deleteMessage', { title: deleting.title, count: deleting.people })
            : ''
        }
        confirmLabel={t('ui.delete')}
        destructive
        busy={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(t('scheme.deleted'))
              if (active === deleting.id) onPick(null)
              setDeleting(null)
            },
            onError: (e) => toast.error(e instanceof Error ? e.message : t('ui.couldNotDelete')),
          })
        }
        onClose={() => setDeleting(null)}
      />
    </section>
  )
}

// ------------------------------------------------------------------ the dialog

type Row = Beneficiary & { key: number }
let nextKey = 1
const blankRow = (): Row => ({ key: nextKey++, name: '', mobile: '', geoId: '', note: '' })

export function SchemeDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const { language } = useLanguage()
  const types = useWorkTypes()
  const { create } = useSchemeMutations()
  const id = useId()
  const formId = `${id}-form`
  const [form, setForm] = useState({
    type: 'SCHEME',
    title: '',
    description: '',
    geoId: '',
    date: indiaToday(),
  })
  const [rows, setRows] = useState<Row[]>(() => [blankRow(), blankRow(), blankRow()])
  const [paste, setPaste] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const filled = rows.filter((r) => r.name.trim())

  const setRow = (key: number, changes: Partial<Row>) =>
    setRows((all) => all.map((r) => (r.key === key ? { ...r, ...changes } : r)))

  const addPasted = () => {
    const people = parsePeople(paste ?? '')
    if (!people.length) {
      toast.error(t('scheme.noNames'))
      return
    }
    setRows((all) => [
      ...all.filter((r) => r.name.trim()),
      ...people.map((p) => ({ ...blankRow(), ...p })),
    ])
    setPaste(null)
    toast.success(t('scheme.addedToList', { count: people.length }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (form.title.trim().length < 3) found.title = t('scheme.enterTitle')
    if (form.description.trim().length < 5) found.description = t('scheme.min5')
    if (!form.geoId) found.geoId = t('scheme.choosePlace')
    if (!form.date) found.date = t('scheme.enterDate')
    if (!filled.length) found.people = t('scheme.addOne')
    filled.forEach((r) => {
      if (r.name.trim().length < 2) found[`name-${r.key}`] = t('scheme.nameShort')
      // Required: each person helped is called from Super Data
      if ((r.mobile ?? '').replace(/\D/g, '').length < 10)
        found[`mobile-${r.key}`] = t('scheme.tenDigits')
    })
    const missing = filled.filter((r) => found[`mobile-${r.key}`]).length
    if (missing)
      found.people =
        missing === 1 ? t('scheme.missingOne') : t('scheme.missingMany', { count: missing })
    setErrors(found)
    if (Object.keys(found).length) return
    setError(null)
    try {
      const saved = await create.mutateAsync({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        beneficiaries: filled.map((r) => ({
          name: r.name.trim(),
          mobile: r.mobile.trim(),
          geoId: r.geoId || undefined,
          note: r.note?.trim() || undefined,
        })),
      })
      toast.success(t('scheme.saved', { count: saved.people }), {
        description: t('scheme.savedNote'),
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('ui.couldNotSave'))
    }
  }

  return (
    <Dialog
      open
      size="xl"
      onClose={onClose}
      title={t('scheme.addTitle')}
      description={t('scheme.addDescription')}
      footer={
        <>
          <span className="mr-auto text-xs text-muted-foreground">
            {filled.length === 1
              ? t('scheme.helpedOne')
              : t('scheme.helpedMany', { count: filled.length })}
          </span>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('ui.cancel')}
          </Button>
          <Button
            loading={create.isPending}
            type="submit"
            form={formId}
            size="sm"
            disabled={create.isPending}
          >
            {filled.length === 0
              ? t('ui.save')
              : filled.length === 1
                ? t('scheme.saveOne')
                : t('scheme.saveMany', { count: filled.length })}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldShell
            id={`${id}-title`}
            label={t('scheme.title')}
            required
            wide
            error={errors.title}
          >
            <input
              id={`${id}-title`}
              className={inputClass}
              maxLength={150}
              placeholder={t('scheme.titleHint')}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FieldShell>
          <FieldShell id={`${id}-type`} label={t('scheme.helpGiven')} required>
            <select
              id={`${id}-type`}
              className={inputClass}
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              {types.data?.types.map((w) => (
                <option key={w.value} value={w.value}>
                  {(language === 'mr' && w.labelMr) || w.label}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell id={`${id}-date`} label={t('ui.date')} required error={errors.date}>
            <input
              id={`${id}-date`}
              type="date"
              className={inputClass}
              max={indiaToday()}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-geo`}
            label={t('scheme.place')}
            required
            wide
            help={t('scheme.placeHelp')}
            error={errors.geoId}
          >
            <PlaceSelect
              id={`${id}-geo`}
              value={form.geoId}
              onChange={(e) => setForm({ ...form, geoId: e.target.value })}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-description`}
            label={t('scheme.whatDone')}
            required
            wide
            error={errors.description}
          >
            <textarea
              id={`${id}-description`}
              rows={2}
              maxLength={1000}
              className={`${inputClass} h-auto py-2`}
              placeholder={t('scheme.whatHint')}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FieldShell>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <UsersRound className="size-4" aria-hidden /> {t('scheme.peopleHelped')}
            </h3>
            <span className="text-xs text-muted-foreground">{t('scheme.required')}</span>
            <span className="ml-auto flex gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPaste(paste === null ? '' : null)}
              >
                <ClipboardPaste className="size-3.5" aria-hidden /> {t('scheme.paste')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={rows.length >= MAX_PEOPLE}
                onClick={() => setRows([...rows, blankRow()])}
              >
                <Plus className="size-3.5" aria-hidden /> {t('scheme.addPerson')}
              </Button>
            </span>
          </div>

          {paste !== null && (
            <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
              <label htmlFor={`${id}-paste`} className="text-xs text-muted-foreground">
                {t('scheme.pasteHelp')}
              </label>
              <textarea
                id={`${id}-paste`}
                rows={5}
                className={`${inputClass} h-auto py-2 font-mono text-xs`}
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setPaste(null)}>
                  {t('ui.cancel')}
                </Button>
                <Button type="button" size="sm" onClick={addPasted}>
                  {t('scheme.addPasted', { count: parsePeople(paste).length || '' })}
                </Button>
              </div>
            </div>
          )}

          {errors.people && <p className="text-xs text-critical">{errors.people}</p>}
          <div className="max-h-80 overflow-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-muted text-xs text-muted-foreground">
                <tr className="text-left">
                  <th className="w-10 px-2 py-2 text-center font-medium">#</th>
                  <th className="px-2 py-2 font-medium">
                    {t('scheme.name')} <span className="text-critical">*</span>
                  </th>
                  <th className="w-40 px-2 py-2 font-medium">
                    {t('scheme.mobile')} <span className="text-critical">*</span>
                  </th>
                  <th className="hidden w-56 px-2 py-2 font-medium md:table-cell">
                    {t('scheme.villageIfDifferent')}
                  </th>
                  <th className="hidden px-2 py-2 font-medium lg:table-cell">{t('ui.note')}</th>
                  <th className="w-10 px-2 py-2">
                    <span className="sr-only">{t('scheme.remove')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r, i) => (
                  <tr key={r.key}>
                    <td className="px-2 py-1.5 text-center text-xs text-muted-foreground tabular-nums">
                      {i + 1}
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        aria-label={t('scheme.nameOf', { n: i + 1 })}
                        aria-invalid={Boolean(errors[`name-${r.key}`]) || undefined}
                        className={`${inputClass} h-8`}
                        maxLength={120}
                        value={r.name}
                        onChange={(e) => setRow(r.key, { name: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        aria-label={t('scheme.mobileOf', { n: i + 1 })}
                        aria-invalid={Boolean(errors[`mobile-${r.key}`]) || undefined}
                        type="tel"
                        className={cn(
                          `${inputClass} h-8`,
                          errors[`mobile-${r.key}`] && 'border-critical',
                        )}
                        maxLength={20}
                        value={r.mobile}
                        onChange={(e) => setRow(r.key, { mobile: e.target.value })}
                      />
                    </td>
                    <td className="hidden px-2 py-1.5 md:table-cell">
                      <PlaceSelect
                        aria-label={t('scheme.villageOf', { n: i + 1 })}
                        className={`${inputClass} h-8 text-xs`}
                        placeholder={t('scheme.sameAsAbove')}
                        value={r.geoId}
                        onChange={(e) => setRow(r.key, { geoId: e.target.value })}
                      />
                    </td>
                    <td className="hidden px-2 py-1.5 lg:table-cell">
                      <input
                        aria-label={t('scheme.noteOf', { n: i + 1 })}
                        className={`${inputClass} h-8`}
                        maxLength={300}
                        placeholder={t('ui.optional')}
                        value={r.note}
                        onChange={(e) => setRow(r.key, { note: e.target.value })}
                      />
                    </td>
                    <td className="px-1 py-1.5">
                      <button
                        type="button"
                        aria-label={t('scheme.removeOf', { n: i + 1 })}
                        onClick={() =>
                          setRows(
                            rows.length > 1 ? rows.filter((x) => x.key !== r.key) : [blankRow()],
                          )
                        }
                        className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-critical"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <FormError>{error}</FormError>
      </form>
    </Dialog>
  )
}

/** Shown in place of the type of help for a person helped through scheme work */
export function SchemeBadge({ title }: { title: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
      <Landmark className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{title}</span>
    </span>
  )
}
