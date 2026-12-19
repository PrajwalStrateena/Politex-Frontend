import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  History,
  RefreshCw,
  SkipForward,
  Upload,
  XCircle,
} from 'lucide-react'
import { useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import { useComplaintsMeta } from '@/api/complaintsApi'
import {
  useImport,
  useImportMutations,
  useImports,
  type BatchStatus,
  type CheckedImport,
  type ColumnMapping,
  type ImportBatch,
  type ImportDefaults,
  type ImportField,
  type ImportRow,
  type RowFix,
  type RowStatus,
  type UploadedImport,
} from '@/api/importsApi'
import { Button } from '@/components/ui/button'
import { StatusLabel, type StatusTone } from '@/components/ui/status-label'
import { PlaceSelect } from '@/features/grievances/components/place-select'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDateTime, number } from '@/lib/format'
import { cn } from '@/lib/utils'

const FIELDS: { key: ImportField; label: string; required?: boolean; help: string }[] = [
  { key: 'description', label: 'Complaint', required: true, help: 'What the citizen asked for' },
  { key: 'receivedAt', label: 'Complaint date', required: true, help: '15/12/2026, १५-१२-२०२६ …' },
  { key: 'place', label: 'Village or ward', help: 'Matched to the village / prabhag list' },
  { key: 'category', label: 'Category', help: 'Else guessed from the complaint text' },
  { key: 'citizenName', label: 'Citizen name', help: 'Optional' },
  { key: 'citizenMobile', label: 'Mobile', help: '+91, spaces, Marathi digits are fine' },
]

/** Fields whose column can be typed in an old (non-Unicode) Marathi font */
const TEXT_FIELDS: ImportField[] = ['description', 'citizenName', 'place', 'category']

const LANGUAGE: Record<string, string> = { MR: 'Marathi', HI: 'Hindi', EN: 'English' }

const ROW_STATUS: Record<
  RowStatus,
  { label: string; tone: StatusTone; icon: typeof CheckCircle2 }
> = {
  ready: { label: 'Ready', tone: 'good', icon: CheckCircle2 },
  imported: { label: 'Imported', tone: 'good', icon: CheckCircle2 },
  duplicate: { label: 'Duplicate', tone: 'warning', icon: Copy },
  problem: { label: 'Needs a fix', tone: 'critical', icon: XCircle },
  skipped: { label: 'Skipped', tone: 'neutral', icon: SkipForward },
}

const HOW: Record<string, string> = {
  exact: 'exact',
  contains: 'found in text',
  fuzzy: 'closest spelling',
  chosen: 'picked by you',
  default: 'default',
  column: 'from file',
  keyword: 'from words',
}

const steps = ['Upload', 'Match columns', 'Check rows', 'Done'] as const

/** Import an office complaint register (Excel / CSV): upload → map columns → check rows → import. */
export function ImportPage() {
  const { can } = usePermissions()
  const [params, setParams] = useSearchParams()
  const batchId = params.get('batch') ? Number(params.get('batch')) : null
  const open = (id: number | null) => setParams(id ? { batch: String(id) } : {}, { replace: false })

  if (!can('grievances.assign')) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Your role cannot import complaints.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <FileSpreadsheet className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Import register</h1>
            <p className="text-sm text-muted-foreground">
              Bring the office’s Excel or CSV complaint register into Politex. Nothing is saved
              until you press Import.
            </p>
          </div>
        </div>
        <Link
          to="/grievances"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Grievances
        </Link>
      </div>
      {batchId === null ? (
        <UploadStep onUploaded={open} />
      ) : (
        <Wizard id={batchId} onReset={() => open(null)} />
      )}
    </div>
  )
}

// ------------------------------------------------------------------ step header

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-xs font-medium">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-2.5 py-1',
              i === current && 'border-primary bg-primary text-primary-foreground',
              i < current && 'border-good/40 bg-good/10',
              i > current && 'text-muted-foreground',
            )}
            aria-current={i === current ? 'step' : undefined}
          >
            {i < current ? <CheckCircle2 className="size-3.5 text-good" aria-hidden /> : i + 1} {s}
          </span>
          {i < steps.length - 1 && <span className="h-px w-4 bg-border" aria-hidden />}
        </li>
      ))}
    </ol>
  )
}

function Card({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

// ------------------------------------------------------------------ 1. upload

function UploadStep({ onUploaded }: { onUploaded: (id: number) => void }) {
  const inputId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const { upload } = useImportMutations()

  const send = async (file: File | undefined) => {
    if (!file) return
    try {
      const saved = await upload.mutateAsync(file)
      toast.success(`${saved.fileName}: ${number.format(saved.totalRows)} rows read`)
      if (saved.warning) toast.warning(saved.warning)
      onUploaded(saved.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not read the file')
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  return (
    <>
      <Steps current={0} />
      <Card title="Upload the register">
        {/* Drop zone; the file input inside it is the keyboard / screen-reader way in */}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            void send(e.dataTransfer.files[0])
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors',
            dragging ? 'border-accent bg-accent/10' : 'hover:bg-muted/60',
            upload.isPending && 'pointer-events-none opacity-60',
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-accent/15 text-accent-foreground">
            <Upload className="size-5" aria-hidden />
          </span>
          <span className="text-sm font-medium">
            {upload.isPending
              ? 'Reading the file…'
              : 'Drop the Excel or CSV file here, or click to choose'}
          </span>
          <span className="max-w-md text-xs text-muted-foreground">
            .xlsx or .csv, up to 5 MB and 5,000 rows. Marathi, Hindi and English headings are
            recognised. For CSV from Excel, use Save As → “CSV UTF-8” so Marathi text is kept.
          </span>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept=".xlsx,.xlsm,.csv,.txt"
            className="sr-only"
            onChange={(e) => void send(e.target.files?.[0])}
          />
        </label>
      </Card>
      <HistoryList onOpen={onUploaded} />
    </>
  )
}

const BATCH_STATUS: Record<
  BatchStatus,
  { label: string; tone: StatusTone; icon: typeof CheckCircle2 }
> = {
  PENDING: { label: 'Columns not matched', tone: 'neutral', icon: History },
  VALIDATED: { label: 'Checked, not imported', tone: 'warning', icon: AlertTriangle },
  IMPORTED: { label: 'Imported', tone: 'good', icon: CheckCircle2 },
  PARTIAL: { label: 'Imported (some rows left)', tone: 'good', icon: CheckCircle2 },
  FAILED: { label: 'Failed', tone: 'critical', icon: XCircle },
}

function HistoryList({ onOpen }: { onOpen: (id: number) => void }) {
  const list = useImports()
  const rows = list.data ?? []
  return (
    <Card title="Earlier imports">
      {list.isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : list.isError ? (
        <p className="text-sm text-critical">{list.error.message}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files imported yet.</p>
      ) : (
        <div className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="px-4 py-2 font-medium sm:px-2">File</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 text-right font-medium">Rows</th>
                <th className="px-2 py-2 text-right font-medium">Imported</th>
                <th className="px-2 py-2 font-medium">By</th>
                <th className="px-2 py-2 font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const s = BATCH_STATUS[b.status]
                return (
                  <tr key={b.id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-2 sm:px-2">
                      <button
                        type="button"
                        onClick={() => onOpen(b.id)}
                        className="font-medium underline-offset-2 hover:underline"
                      >
                        {b.fileName}
                      </button>
                    </td>
                    <td className="px-2 py-2">
                      <StatusLabel {...s} />
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {number.format(b.totalRows)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {number.format(b.importedRows)}
                    </td>
                    <td className="px-2 py-2">{b.uploadedByName ?? '—'}</td>
                    <td className="px-2 py-2 whitespace-nowrap">{formatDateTime(b.startedAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

// ------------------------------------------------------------------ wizard (steps 2–4)

function Wizard({ id, onReset }: { id: number; onReset: () => void }) {
  const batch = useImport(id)
  if (batch.isPending)
    return <p className="py-12 text-center text-sm text-muted-foreground">Loading…</p>
  if (batch.isError)
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-sm">
        <p className="text-critical">{batch.error.message}</p>
        <Button variant="outline" size="sm" onClick={onReset}>
          Start again
        </Button>
      </div>
    )
  return <WizardSteps key={id} detail={batch.data} onReset={onReset} />
}

function WizardSteps({
  detail,
  onReset,
}: {
  detail: UploadedImport & Partial<CheckedImport>
  onReset: () => void
}) {
  const done = detail.status === 'IMPORTED' || detail.status === 'PARTIAL'
  const [step, setStep] = useState<1 | 2 | 3>(done ? 3 : detail.status === 'VALIDATED' ? 2 : 1)
  const [mapping, setMapping] = useState<ColumnMapping>(detail.mapping)
  const [defaults, setDefaults] = useState<ImportDefaults>(detail.defaults ?? {})
  const [convert, setConvert] = useState<string[]>(detail.convert ?? [])
  const [checked, setChecked] = useState<CheckedImport | null>(
    detail.status === 'VALIDATED' && detail.rows ? (detail as CheckedImport) : null,
  )
  const [imported, setImported] = useState<{ line: number; ticketNo: string }[] | null>(null)
  const { preview } = useImportMutations()

  const runCheck = async (fixes: Record<number, RowFix>) => {
    try {
      const result = await preview.mutateAsync({
        id: detail.id,
        input: { mapping, defaults, fixes, convert },
      })
      setChecked(result)
      setStep(2)
      return result
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not check the rows')
      return null
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Steps current={step} />
        <Button variant="ghost" size="sm" onClick={onReset}>
          Upload another file
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <FileSpreadsheet className="size-3.5" aria-hidden /> {detail.fileName}
        </span>
        <span>{number.format(detail.totalRows)} rows</span>
        <span>{detail.encoding === 'xlsx' ? 'Excel' : `CSV · ${detail.encoding}`}</span>
        {detail.uploadedByName && <span>by {detail.uploadedByName}</span>}
      </div>
      {detail.warning && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-warning bg-warning/10 p-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          {detail.warning}
        </p>
      )}

      {step === 1 && (
        <MapStep
          detail={detail}
          mapping={mapping}
          setMapping={setMapping}
          defaults={defaults}
          setDefaults={setDefaults}
          convert={convert}
          setConvert={setConvert}
          busy={preview.isPending}
          onNext={() => void runCheck({})}
        />
      )}
      {step === 2 && checked && (
        <ReviewStep
          batch={checked}
          busy={preview.isPending}
          onBack={() => setStep(1)}
          onRecheck={runCheck}
          onImported={(rows) => {
            setImported(rows)
            setStep(3)
          }}
        />
      )}
      {step === 3 && <DoneStep detail={detail} imported={imported} onReset={onReset} />}
    </>
  )
}

// ------------------------------------------------------------------ 2. match columns

function MapStep({
  detail,
  mapping,
  setMapping,
  defaults,
  setDefaults,
  convert,
  setConvert,
  busy,
  onNext,
}: {
  detail: UploadedImport
  mapping: ColumnMapping
  setMapping: (m: ColumnMapping) => void
  defaults: ImportDefaults
  setDefaults: (d: ImportDefaults) => void
  convert: string[]
  setConvert: (c: string[]) => void
  busy: boolean
  onNext: () => void
}) {
  const id = useId()
  const meta = useComplaintsMeta()
  const missing = FIELDS.filter((f) => f.required && !mapping[f.key])
  const sampleOf = (header: string | null | undefined) =>
    header
      ? convert.includes(header) && detail.sampleConverted[header]
        ? detail.sampleConverted[header]
        : detail.sample
            .map((r) => r[header])
            .filter((v) => v !== null && v !== undefined && v !== '')
            .slice(0, 3)
            .map(String)
      : []
  // Text columns in use whose sample has English letters: they may be Kruti Dev typed without its font
  const fontColumns = [
    ...new Set(
      TEXT_FIELDS.map((f) => mapping[f]).filter(
        (h): h is string => !!h && (!!detail.sampleConverted[h] || h in detail.legacyFonts),
      ),
    ),
  ]
  const toggleConvert = (header: string, on: boolean) =>
    setConvert(on ? [...convert, header] : convert.filter((h) => h !== header))

  return (
    <>
      <Card title="Which column is which?">
        <p className="-mt-2 text-sm text-muted-foreground">
          Politex guessed from the headings. Check each one against the sample values from your
          file.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {FIELDS.map((f) => {
            const values = sampleOf(mapping[f.key])
            return (
              <div key={f.key} className="flex flex-col gap-1.5 rounded-lg border p-3">
                <label
                  htmlFor={`${id}-${f.key}`}
                  className="flex items-baseline justify-between gap-2 text-sm font-medium"
                >
                  <span>
                    {f.label}
                    {f.required && <span className="text-critical"> *</span>}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">{f.help}</span>
                </label>
                <select
                  id={`${id}-${f.key}`}
                  value={mapping[f.key] ?? ''}
                  onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value || null })}
                  className={cn(inputClass, f.required && !mapping[f.key] && 'border-critical')}
                >
                  <option value="">{f.required ? 'Choose a column…' : 'Not in this file'}</option>
                  {detail.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                <p className="min-h-4 truncate text-xs text-muted-foreground" lang="mr">
                  {values.length
                    ? `e.g. ${values.join(' · ')}`
                    : mapping[f.key]
                      ? 'Empty in the first rows'
                      : ''}
                </p>
              </div>
            )
          })}
        </div>
      </Card>

      {fontColumns.length > 0 && (
        <Card title="Old Marathi fonts">
          <p className="-mt-2 text-sm text-muted-foreground">
            Registers typed in Kruti Dev look like English letters once the font is gone (“fdlku” is
            किसान). Tick a column to convert it to Marathi.
            {Object.keys(detail.legacyFonts).length > 0 &&
              ' Politex ticked the columns that look typed in Kruti Dev.'}
          </p>
          <ul className="flex flex-col gap-2">
            {fontColumns.map((h) => {
              const font = detail.legacyFonts[h]
              const raw = detail.sample
                .map((r) => r[h])
                .filter((v): v is string => typeof v === 'string' && v !== '')
                .slice(0, 1)
              const converted = detail.sampleConverted[h]?.slice(0, 1) ?? []
              return (
                <li key={h} className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={convert.includes(h)}
                      disabled={font === 'shreelipi'}
                      onChange={(e) => toggleConvert(h, e.target.checked)}
                      className="size-4 accent-primary"
                    />
                    {h}
                    <span className="text-xs font-normal text-muted-foreground">
                      {font === 'shreelipi'
                        ? 'Shree-Lipi font: cannot convert yet'
                        : font === 'krutidev'
                          ? 'Typed in Kruti Dev'
                          : 'Typed in English letters'}
                    </span>
                  </label>
                  {raw.length > 0 && font !== 'shreelipi' && (
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="font-mono">{raw[0]}</span>
                      {converted.length > 0 && (
                        <>
                          {' → '}
                          <span lang="mr" className="text-foreground">
                            {converted[0]}
                          </span>
                        </>
                      )}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <Card title="When a row does not say">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-defcat`} className="text-sm font-medium">
              Category to use
            </label>
            <select
              id={`${id}-defcat`}
              value={defaults.categoryId ?? ''}
              onChange={(e) => setDefaults({ ...defaults, categoryId: e.target.value || null })}
              className={inputClass}
            >
              <option value="">None — I will pick per row</option>
              {meta.data?.categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                  {c.labelMr ? ` · ${c.labelMr}` : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Used only when the file has no category and the complaint words do not suggest one.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-defgeo`} className="text-sm font-medium">
              Village or ward to use
            </label>
            <PlaceSelect
              id={`${id}-defgeo`}
              value={defaults.geoId ?? ''}
              onChange={(e) => setDefaults({ ...defaults, geoId: e.target.value || null })}
              placeholder="None — I will pick per row"
            />
            <p className="text-xs text-muted-foreground">
              Handy when the whole register is from one village. Rows whose place is recognised keep
              it.
            </p>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {missing.length > 0 && (
          <p className="text-sm text-critical">
            Choose the {missing.map((f) => f.label.toLowerCase()).join(' and ')} column.
          </p>
        )}
        <Button onClick={onNext} disabled={busy || missing.length > 0}>
          {busy ? (
            <>
              <RefreshCw className="size-4 animate-spin" aria-hidden /> Cleaning and checking…
            </>
          ) : (
            'Clean and check rows'
          )}
        </Button>
      </div>
    </>
  )
}

// ------------------------------------------------------------------ 3. check rows

const istDateTime = (value: string | null | undefined) =>
  value ? formatDateTime(new Date(`${value}:00+05:30`).toISOString()) : '—'

function ReviewStep({
  batch,
  busy,
  onBack,
  onRecheck,
  onImported,
}: {
  batch: CheckedImport
  busy: boolean
  onBack: () => void
  onRecheck: (fixes: Record<number, RowFix>) => Promise<CheckedImport | null>
  onImported: (rows: { line: number; ticketNo: string }[]) => void
}) {
  const meta = useComplaintsMeta()
  const { commit } = useImportMutations()
  const [filter, setFilter] = useState<RowStatus | 'all'>(
    batch.counts.problem > 0 ? 'problem' : 'all',
  )
  const [fixes, setFixes] = useState(() => appliedFixes(batch))
  const [dirty, setDirty] = useState(false)
  const [withDuplicates, setWithDuplicates] = useState(false)

  const recheck = async () => {
    const result = await onRecheck(fixes)
    if (result) {
      setFixes(appliedFixes(result))
      setDirty(false)
    }
  }

  const setFix = (line: number, change: RowFix) => {
    setFixes((all) => ({ ...all, [line]: { ...all[line], ...change } }))
    setDirty(true)
  }

  const rows = useMemo(
    () => (filter === 'all' ? batch.rows : batch.rows.filter((r) => r.status === filter)),
    [batch.rows, filter],
  )
  const toImport = batch.counts.ready + (withDuplicates ? batch.counts.duplicate : 0)

  const doImport = async () => {
    try {
      const saved = await commit.mutateAsync({ id: batch.id, includeDuplicates: withDuplicates })
      toast.success(`Imported ${number.format(saved.imported.length)} complaints`)
      onImported(saved.imported)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not import')
    }
  }

  const tabs: { key: RowStatus | 'all'; label: string; count: number }[] = [
    { key: 'all', label: 'All rows', count: batch.rows.length },
    { key: 'ready', label: 'Ready', count: batch.counts.ready },
    { key: 'duplicate', label: 'Duplicates', count: batch.counts.duplicate },
    { key: 'problem', label: 'Need a fix', count: batch.counts.problem },
    { key: 'skipped', label: 'Skipped', count: batch.counts.skipped },
  ]

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="tablist" aria-label="Rows">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={filter === t.key}
            onClick={() => setFilter(t.key)}
            className={cn(
              'flex flex-col items-start rounded-xl border bg-card px-3 py-2 text-left shadow-card transition-colors hover:bg-muted/60',
              filter === t.key && 'border-primary ring-1 ring-primary',
            )}
          >
            <span className="text-xs text-muted-foreground">{t.label}</span>
            <span
              className={cn(
                'text-xl font-bold tabular-nums',
                t.key === 'problem' && t.count > 0 && 'text-critical',
                t.key === 'duplicate' && t.count > 0 && 'text-warning',
                t.key === 'ready' && t.count > 0 && 'text-good',
              )}
            >
              {number.format(t.count)}
            </span>
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border bg-card shadow-card">
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">No rows here.</p>
        ) : (
          <ul className="divide-y">
            {rows.map((r) => (
              <RowItem
                key={r.line}
                row={r}
                fix={fixes[r.line]}
                categories={meta.data?.categories ?? []}
                onFix={(change) => setFix(r.line, change)}
              />
            ))}
          </ul>
        )}
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:pr-20">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="size-4" aria-hidden /> Columns
          </Button>
          {batch.counts.duplicate > 0 && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={withDuplicates}
                onChange={(e) => setWithDuplicates(e.target.checked)}
                className="size-4 accent-primary"
              />
              Also import the {batch.counts.duplicate} duplicate
              {batch.counts.duplicate === 1 ? '' : 's'}
            </label>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={dirty ? 'default' : 'outline'}
            size="sm"
            disabled={busy}
            onClick={() => void recheck()}
          >
            <RefreshCw className={cn('size-4', busy && 'animate-spin')} aria-hidden />
            {dirty ? 'Apply my fixes and re-check' : 'Re-check'}
          </Button>
          <Button
            size="sm"
            disabled={dirty || busy || commit.isPending || toImport === 0}
            onClick={() => void doImport()}
          >
            {commit.isPending
              ? 'Importing…'
              : `Import ${number.format(toImport)} complaint${toImport === 1 ? '' : 's'}`}
          </Button>
        </div>
      </div>
      {dirty && (
        <p className="-mt-2 text-right text-xs text-muted-foreground">
          Re-check to apply your fixes before importing.
        </p>
      )}
    </>
  )
}

/** Fixes the server already applied come back in the rows ("picked by you", "Skipped") */
function appliedFixes(batch: CheckedImport) {
  const kept: Record<number, RowFix> = {}
  for (const r of batch.rows) {
    const fix: RowFix = {}
    if (r.place?.how === 'chosen') fix.geoId = r.place.code
    if (r.category?.how === 'chosen') fix.categoryId = r.category.code
    if (r.status === 'skipped') fix.skip = true
    if (Object.keys(fix).length) kept[r.line] = fix
  }
  return kept
}

function RowItem({
  row,
  fix,
  categories,
  onFix,
}: {
  row: ImportRow
  fix: RowFix | undefined
  categories: { value: string; label: string; labelMr: string | null }[]
  onFix: (change: RowFix) => void
}) {
  const s = ROW_STATUS[row.status]
  const needsPlace = !row.place || row.place.how === 'chosen' || row.place.how === 'fuzzy'
  const needsCategory =
    !row.category || row.category.how === 'chosen' || row.category.how === 'keyword'
  const skipped = fix?.skip ?? false

  return (
    <li className={cn('flex flex-col gap-2 px-4 py-3', skipped && 'opacity-60')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-mono text-xs text-muted-foreground">Line {row.line}</span>
        <StatusLabel {...s} className="text-xs font-medium" />
        <span className="text-xs text-muted-foreground">{istDateTime(row.receivedAt)}</span>
        {row.languageCode && (
          <span
            className="rounded bg-muted px-1 py-px text-[10px] font-medium text-muted-foreground"
            title="Language of the complaint text"
          >
            {LANGUAGE[row.languageCode] ?? row.languageCode}
            {row.romanized ? ' in English letters' : ''}
          </span>
        )}
        {row.citizenName && <span className="text-xs">{row.citizenName}</span>}
        {row.citizenMobile && (
          <span className="font-mono text-xs text-muted-foreground">{row.citizenMobile}</span>
        )}
        {row.duplicateOf && (
          <span className="text-xs text-warning">
            Same as{' '}
            {row.duplicateOf.startsWith('CMP') ? (
              <Link
                to={`/grievances/${row.duplicateOf}`}
                target="_blank"
                className="font-medium underline"
              >
                {row.duplicateOf}
              </Link>
            ) : (
              row.duplicateOf
            )}
          </span>
        )}
        <label className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={skipped}
            onChange={(e) => onFix({ skip: e.target.checked })}
            className="size-3.5 accent-primary"
          />
          Skip
        </label>
      </div>
      {row.description && (
        <p
          className="line-clamp-2 text-sm"
          lang={
            row.romanized
              ? undefined
              : row.languageCode === 'MR'
                ? 'mr'
                : row.languageCode === 'HI'
                  ? 'hi'
                  : undefined
          }
        >
          {row.description}
        </p>
      )}
      <div className="grid gap-2 text-xs sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground">
            Place{row.placeText ? ` in file: “${row.placeText}”` : ''}
            {row.place && (
              <>
                {' → '}
                <span className="font-medium text-foreground">{row.place.name}</span>{' '}
                <How how={row.place.how} score={row.place.score} />
              </>
            )}
          </span>
          {needsPlace && !skipped && (
            <PlaceSelect
              aria-label={`Village or ward for line ${row.line}`}
              value={fix?.geoId ?? ''}
              onChange={(e) => onFix({ geoId: e.target.value || null })}
              placeholder={row.place ? 'Keep this match' : 'Pick the village or ward…'}
              className={cn(
                inputClass,
                'h-8 text-xs',
                !row.place && !fix?.geoId && 'border-critical',
              )}
            />
          )}
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground">
            Category
            {row.category ? (
              <>
                {' → '}
                <span className="font-medium text-foreground">{row.category.name}</span>{' '}
                <How how={row.category.how} />
                {row.category.keyword && <span> (“{row.category.keyword}”)</span>}
              </>
            ) : (
              ': not found'
            )}
          </span>
          {needsCategory && !skipped && (
            <select
              aria-label={`Category for line ${row.line}`}
              value={fix?.categoryId ?? ''}
              onChange={(e) => onFix({ categoryId: e.target.value || null })}
              className={cn(
                inputClass,
                'h-8 text-xs',
                !row.category && !fix?.categoryId && 'border-critical',
              )}
            >
              <option value="">{row.category ? 'Keep this category' : 'Pick a category…'}</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                  {c.labelMr ? ` · ${c.labelMr}` : ''}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {(row.problems.length > 0 || row.notes.length > 0) && (
        <ul className="flex flex-col gap-0.5 text-xs">
          {row.problems.map((p) => (
            <li key={p} className="flex items-start gap-1.5 text-critical">
              <XCircle className="mt-0.5 size-3 shrink-0" aria-hidden /> {p}
            </li>
          ))}
          {row.notes.map((n) => (
            <li key={n} className="flex items-start gap-1.5 text-muted-foreground">
              <AlertTriangle className="mt-0.5 size-3 shrink-0 text-warning" aria-hidden /> {n}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function How({ how, score }: { how: string; score?: number }) {
  return (
    <span
      className={cn(
        'rounded px-1 py-px text-[10px] font-medium',
        how === 'fuzzy' || how === 'keyword' || how === 'default'
          ? 'bg-warning/15 text-foreground'
          : 'bg-muted text-muted-foreground',
      )}
    >
      {HOW[how] ?? how}
      {how === 'fuzzy' && score ? ` ${Math.round(score * 100)}%` : ''}
    </span>
  )
}

// ------------------------------------------------------------------ 4. done

function DoneStep({
  detail,
  imported,
  onReset,
}: {
  detail: ImportBatch & Partial<CheckedImport>
  imported: { line: number; ticketNo: string }[] | null
  onReset: () => void
}) {
  // Coming back later: the detail rows carry the ticket numbers
  const fresh = useImport(detail.id)
  const data = fresh.data ?? detail
  const tickets =
    imported ??
    (data.rows ?? [])
      .filter((r) => r.ticketNo)
      .map((r) => ({ line: r.line, ticketNo: r.ticketNo! }))
  const left = data.rows?.filter((r) => r.status !== 'imported').length ?? 0

  return (
    <Card title="Import finished">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-good" aria-hidden />
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-base font-semibold">
            {number.format(tickets.length)} complaint{tickets.length === 1 ? '' : 's'} added from{' '}
            {detail.fileName}
          </p>
          <p className="text-muted-foreground">
            Each one starts as “New”, is marked “Imported register” and has its due date set from
            its priority.
            {left > 0 &&
              ` ${number.format(left)} row${left === 1 ? ' was' : 's were'} not imported (duplicates, problems or skipped).`}
          </p>
        </div>
      </div>
      {tickets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tickets.slice(0, 60).map((t) => (
            <Link
              key={t.ticketNo}
              to={`/grievances/${t.ticketNo}`}
              className="rounded-md border bg-muted/50 px-2 py-1 font-mono text-xs hover:bg-muted"
              title={`Line ${t.line}`}
            >
              {t.ticketNo}
            </Link>
          ))}
          {tickets.length > 60 && (
            <span className="px-2 py-1 text-xs text-muted-foreground">
              +{tickets.length - 60} more
            </span>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Link
          to="/grievances?source=IMPORT&status=all"
          className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          See them in Grievances
        </Link>
        <Button variant="outline" onClick={onReset}>
          Import another file
        </Button>
      </div>
    </Card>
  )
}
