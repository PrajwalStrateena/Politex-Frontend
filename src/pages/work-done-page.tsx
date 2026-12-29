import {
  ChevronLeft,
  ChevronRight,
  Download,
  HandHeart,
  Landmark,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useId, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import { auditService } from '@/api/privacyApi'
import {
  useWorkDone,
  useWorkDoneMutations,
  useWorkTypes,
  workDoneService,
  type WorkParams,
  type WorkRecord,
} from '@/api/workDoneApi'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/form'
import { Loader } from '@/components/ui/loader'
import { PlaceSelect } from '@/features/grievances/components/place-select'
import { SchemeBadge, SchemeDialog, SchemeStrip } from '@/features/work-done/scheme-work'
import { FieldShell, inputClass } from '@/features/masters/components/master-form-dialog'
import { downloadCsv, toCsv } from '@/lib/csv'
import { formatDate, number } from '@/lib/format'
import { useLanguage, useT } from '@/lib/i18n'

const PAGE_SIZE = 50
/** Rows per request when exporting (the API's maximum) */
const EXPORT_CHUNK = 200

const indiaToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)

/** Every row matching the filters (all pages), as a CSV download; the export is recorded in the audit log. */
async function exportCsv(filters: Omit<WorkParams, 'page' | 'pageSize'>) {
  const items: WorkRecord[] = []
  for (let page = 0; ; page++) {
    const chunk = await workDoneService.list({ ...filters, page, pageSize: EXPORT_CHUNK })
    items.push(...chunk.items)
    if (items.length >= chunk.total || chunk.items.length === 0) break
  }
  const rows: unknown[][] = [
    ['Name', 'Mobile', 'Help given', 'Scheme', 'Details', 'Date', 'Village', 'Ward'],
    ...items.map((w) => [
      w.name,
      w.mobile,
      w.typeName,
      w.groupTitle,
      w.description,
      formatDate(`${w.date}T00:00:00+05:30`),
      w.place,
      w.ward,
    ]),
  ]
  downloadCsv(`work-done-${indiaToday()}`, toCsv(rows))
  const note = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
  await auditService.recordExport('work-done', items.length, note || undefined)
  return items.length
}

/**
 * Work done: help given to people outside the complaint process (jobs, schemes, medical help…), one row per
 * person, with their mobile and village.
 */
export function WorkDonePage() {
  const t = useT()
  const { language } = useLanguage()
  const { can } = usePermissions()
  const ids = { search: useId(), type: useId(), from: useId(), to: useId() }
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const page = Number(get('page')) || 0
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }
  const filters = {
    search: get('search') || undefined,
    type: get('type') || undefined,
    from: get('from') || undefined,
    to: get('to') || undefined,
    group: get('group') ? Number(get('group')) : undefined,
  }
  const list = useWorkDone({ ...filters, page, pageSize: PAGE_SIZE })
  const types = useWorkTypes()
  const { remove } = useWorkDoneMutations()
  const [editing, setEditing] = useState<WorkRecord | 'new' | null>(null)
  const [addingScheme, setAddingScheme] = useState(false)
  const [exporting, setExporting] = useState(false)
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const canEdit = can('grievances.assign')
  const canDelete = can('grievances.close')

  const onExport = async () => {
    setExporting(true)
    try {
      const count = await exportCsv(filters)
      toast.success(`Exported ${number.format(count)} records`)
    } catch (error) {
      toast.error(`Export failed. ${error instanceof Error ? error.message : ''}`)
    } finally {
      setExporting(false)
    }
  }

  const [deleting, setDeleting] = useState<WorkRecord | null>(null)
  const onDelete = async (w: WorkRecord) => {
    try {
      await remove.mutateAsync(w.id)
      toast.success('Record deleted')
      setDeleting(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <HandHeart className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Work done</h1>
            <p className="text-sm text-muted-foreground">
              {list.data ? `${number.format(total)} people helped` : <Loader variant="inline" />}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            loading={exporting}
            variant="outline"
            disabled={exporting || total === 0}
            onClick={() => void onExport()}
          >
            {!exporting && <Download className="size-4" aria-hidden />}{' '}
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
          {canEdit && (
            <>
              <Button variant="outline" onClick={() => setAddingScheme(true)}>
                <Landmark className="size-4" aria-hidden /> {t('scheme.button')}
              </Button>
              <Button onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden /> Add work
              </Button>
            </>
          )}
        </div>
      </div>

      <SchemeStrip
        active={filters.group ?? null}
        canDelete={canDelete}
        onPick={(scheme) =>
          set({ group: scheme ? String(scheme.id) : null, groupTitle: scheme?.title ?? null })
        }
      />

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          // Search on Enter, not per key: each page of full numbers is a line in the audit log
          e.preventDefault()
          const value = new FormData(e.currentTarget).get('search')
          set({ search: String(value ?? '').trim() || null })
        }}
      >
        <label htmlFor={ids.search} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Search
          <input
            id={ids.search}
            type="search"
            name="search"
            placeholder="Name, village or details"
            className={`${inputClass} w-56`}
            defaultValue={get('search')}
          />
        </label>
        <label htmlFor={ids.type} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Help given
          <select
            id={ids.type}
            className={`${inputClass} w-52`}
            value={get('type')}
            onChange={(e) => set({ type: e.target.value || null })}
          >
            <option value="">Every type</option>
            {types.data?.types.map((t) => (
              <option key={t.value} value={t.value}>
                {(language === 'mr' && t.labelMr) || t.label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={ids.from} className="flex flex-col gap-1 text-xs text-muted-foreground">
          From
          <input
            id={ids.from}
            type="date"
            className={`${inputClass} w-40`}
            value={get('from')}
            onChange={(e) => set({ from: e.target.value || null })}
          />
        </label>
        <label htmlFor={ids.to} className="flex flex-col gap-1 text-xs text-muted-foreground">
          to
          <input
            id={ids.to}
            type="date"
            className={`${inputClass} w-40`}
            value={get('to')}
            onChange={(e) => set({ to: e.target.value || null })}
          />
        </label>
        <Button type="submit" variant="outline">
          Search
        </Button>
        {filters.group !== undefined && (
          <span className="flex h-9 items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 pr-1 pl-3 text-sm">
            <Landmark className="size-3.5 text-primary" aria-hidden />
            <span className="max-w-64 truncate">{get('groupTitle') || t('scheme.section')}</span>
            <button
              type="button"
              aria-label={t('scheme.showEveryone')}
              onClick={() => set({ group: null, groupTitle: null })}
              className="flex size-6 items-center justify-center rounded-full hover:bg-primary/15"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        )}
      </form>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Mobile</th>
              <th className="px-4 py-2.5 font-medium">Help given</th>
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 font-medium">Village / ward</th>
              {(canEdit || canDelete) && (
                <th className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.isError ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
                  Could not load the list. {list.error.message}
                </td>
              </tr>
            ) : list.data?.items.length ? (
              list.data.items.map((w) => (
                <tr key={w.id} className="align-top hover:bg-muted/50">
                  <td className="px-4 py-2.5 font-medium">{w.name}</td>
                  <td className="px-4 py-2.5 font-mono whitespace-nowrap tabular-nums">
                    {w.mobile ?? '—'}
                  </td>
                  <td className="max-w-md px-4 py-2.5">
                    {w.groupTitle ? (
                      <SchemeBadge title={w.groupTitle} />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {(language === 'mr' && w.typeNameMr) || w.typeName}
                      </span>
                    )}
                    <p className="line-clamp-2">{w.description}</p>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {formatDate(`${w.date}T00:00:00+05:30`)}
                  </td>
                  <td className="px-4 py-2.5">
                    {(language === 'mr' && w.placeMr) || w.place}
                    {w.ward && w.ward !== w.place && (
                      <span className="block text-xs text-muted-foreground">{w.ward}</span>
                    )}
                  </td>
                  {(canEdit || canDelete) && (
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${w.name}`}
                          onClick={() => setEditing(w)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${w.name}`}
                          onClick={() => setDeleting(w)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  {list.isPending ? <Loader variant="inline" /> : 'No work recorded yet.'}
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
            <ChevronLeft className="size-4" aria-hidden /> Previous
          </Button>
          <span className="text-muted-foreground">
            Page {page + 1} of {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= pages}
            onClick={() => set({ page: String(page + 1) })}
          >
            Next <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}

      {addingScheme && <SchemeDialog onClose={() => setAddingScheme(false)} />}
      {editing && (
        <WorkDialog record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete record?"
        message={`The record for ${deleting?.name ?? ''} will be removed permanently.`}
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

type WorkForm = {
  type: string
  name: string
  mobile: string
  geoId: string
  description: string
  date: string
}

function WorkDialog({ record, onClose }: { record: WorkRecord | null; onClose: () => void }) {
  const { language } = useLanguage()
  const types = useWorkTypes()
  const { save } = useWorkDoneMutations()
  const id = useId()
  const formId = `${id}-form`
  const [form, setForm] = useState<WorkForm>({
    type: record?.type ?? '',
    name: record?.name ?? '',
    // The API returns the full number only to some roles; a masked one starts blank and is kept if left blank
    mobile: record?.mobile && !record.mobile.startsWith('*') ? record.mobile : '',
    geoId: record?.geoId ?? '',
    description: record?.description ?? '',
    date: record?.date ?? indiaToday(),
  })
  const [errors, setErrors] = useState<Partial<Record<keyof WorkForm, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const update = (changes: Partial<WorkForm>) => {
    setForm((f) => ({ ...f, ...changes }))
    setErrors((e) => {
      const rest = { ...e }
      for (const k of Object.keys(changes)) delete rest[k as keyof WorkForm]
      return rest
    })
  }
  const masked = Boolean(record?.mobile?.startsWith('*'))
  const a11y = (key: keyof WorkForm) => ({
    id: `${id}-${key}`,
    'aria-invalid': Boolean(errors[key]) || undefined,
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found: typeof errors = {}
    if (!form.type) found.type = 'Choose the type of help'
    if (!form.date) found.date = 'Enter the date'
    if (form.name.trim().length < 2) found.name = 'Enter the name'
    if (!form.geoId) found.geoId = 'Choose a village or ward'
    if (form.description.trim().length < 5) found.description = 'At least 5 characters'
    // Required: Super Data is for calling the people helped. A saved number (shown masked) is kept if left blank
    const digits = form.mobile.replace(/\D/g, '')
    if (!(masked && !digits) && digits.slice(-10).length < 10)
      found.mobile = 'Enter a 10-digit mobile number'
    setErrors(found)
    if (Object.keys(found).length) return
    const mobile = form.mobile.trim()
    setError(null)
    try {
      await save.mutateAsync({
        id: record?.id,
        // Left out = keep the saved number (masked ones); an empty string removes it
        body: { ...form, name: form.name.trim(), mobile: masked && !mobile ? undefined : mobile },
      })
      toast.success(record ? 'Record updated' : 'Work recorded')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
    }
  }

  return (
    <Dialog
      open
      size="lg"
      onClose={onClose}
      title={record ? `Edit ${record.name}` : 'Add work done'}
      description="Help given to a person: a job, a scheme, medical help, a certificate…"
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
          <FieldShell id={`${id}-type`} label="Help given" required error={errors.type}>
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
          <FieldShell id={`${id}-date`} label="Date" required error={errors.date}>
            <input
              {...a11y('date')}
              type="date"
              className={inputClass}
              max={indiaToday()}
              value={form.date}
              onChange={(e) => update({ date: e.target.value })}
            />
          </FieldShell>
          <FieldShell id={`${id}-name`} label="Name" required error={errors.name}>
            <input
              {...a11y('name')}
              className={inputClass}
              maxLength={120}
              value={form.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-mobile`}
            label="Mobile"
            required
            error={errors.mobile}
            help={
              masked
                ? `The saved number ending ${record!.mobile!.slice(-4)} is kept if left blank.`
                : undefined
            }
          >
            <input
              {...a11y('mobile')}
              type="tel"
              className={inputClass}
              maxLength={20}
              value={form.mobile}
              onChange={(e) => update({ mobile: e.target.value })}
            />
          </FieldShell>
          <FieldShell id={`${id}-geoId`} label="Village or ward" required wide error={errors.geoId}>
            <PlaceSelect
              {...a11y('geoId')}
              value={form.geoId}
              onChange={(e) => update({ geoId: e.target.value })}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-description`}
            label="Details"
            required
            wide
            error={errors.description}
          >
            <textarea
              {...a11y('description')}
              rows={3}
              maxLength={1000}
              className={`${inputClass} h-auto py-2`}
              placeholder="e.g. Recommendation letter for the MIDC job fair; selected as machine operator"
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </FieldShell>
        </div>
        <FormError>{error}</FormError>
      </form>
    </Dialog>
  )
}
