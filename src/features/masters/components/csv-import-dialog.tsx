import { CircleAlert, CircleCheck, FileDown, Upload } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useMasterMutations, type ImportResult } from '@/api/mastersApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { downloadCsv, parseCsv, toCsv, validateCsvRows, type CsvRecord } from '@/lib/csv'
import { cn } from '@/lib/utils'
import type { MasterConfig } from '../types'

const PREVIEW_ROWS = 20

type Step = 'file' | 'map' | 'preview' | 'done'

/** Template = the import headers in order, so a filled-in template imports as-is */
function downloadTemplate(config: MasterConfig) {
  downloadCsv(`${config.key}-template.csv`, toCsv([Object.keys(config.importMapping ?? {})]))
}

interface CsvImportDialogProps {
  config: MasterConfig
  onClose: () => void
}

/** Choose file → map columns → preview with row errors → import valid rows → summary */
export function CsvImportDialog({ config, onClose }: CsvImportDialogProps) {
  /** [CSV label, field path] pairs from the config */
  const targets = useMemo(() => Object.entries(config.importMapping ?? {}), [config.importMapping])
  const requiredFields = new Set(
    config.fields.flatMap((f) =>
      f.type === 'cascading-select'
        ? f.levels.map((l) => l.name)
        : f.type === 'language-pair'
          ? [`${f.name}.en`]
          : f.required
            ? [f.name]
            : [],
    ),
  )
  const fileId = useId()
  const { importCsv } = useMasterMutations(config.key)

  const [step, setStep] = useState<Step>('file')
  const [fileName, setFileName] = useState('')
  const [records, setRecords] = useState<CsvRecord[]>([])
  /** target label → CSV header chosen for it ('' = not imported) */
  const [columnMap, setColumnMap] = useState<Record<string, string>>({})
  const [validOnly, setValidOnly] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)

  const headers = records[0]?.cells.map((h) => h.trim()) ?? []

  const validation = useMemo(() => {
    if (step !== 'preview' && step !== 'done') return null
    const fileMapping = Object.fromEntries(
      targets.flatMap(([label, field]) => (columnMap[label] ? [[columnMap[label]!, field]] : [])),
    )
    return validateCsvRows(records, fileMapping, config.schema)
  }, [step, records, columnMap, config.schema, targets])

  const errorsByLine = new Map(validation?.errors.map((e) => [e.line, e.reason]))

  const readFile = async (file: File) => {
    const text = await file.text()
    const parsed = parseCsv(text)
    if (parsed.length < 2) {
      toast.error('The file has no data rows')
      return
    }
    const fileHeaders = parsed[0]!.cells.map((h) => h.trim().toLowerCase())
    // Auto-match by header text (or the field name)
    const auto = Object.fromEntries(
      targets.map(([label, field]) => {
        const i = fileHeaders.findIndex(
          (h) => h === label.toLowerCase() || h === field.toLowerCase(),
        )
        return [label, i >= 0 ? parsed[0]!.cells[i]!.trim() : '']
      }),
    )
    setFileName(file.name)
    setRecords(parsed)
    setColumnMap(auto)
    setStep('map')
  }

  const missingRequired = targets.filter(
    ([label, field]) => requiredFields.has(field) && !columnMap[label],
  )

  const downloadErrors = (failed: { line: number; reason: string }[]) => {
    const byLine = new Map(records.map((r) => [r.line, r.cells]))
    downloadCsv(
      `${config.key}-import-errors.csv`,
      toCsv([
        ['Line', 'Reason', ...headers],
        ...failed.map((e) => [e.line, e.reason, ...(byLine.get(e.line) ?? [])]),
      ]),
    )
  }

  const runImport = async () => {
    if (!validation) return
    try {
      const outcome = await importCsv.mutateAsync(
        validation.valid as { line: number; data: Record<string, unknown> }[],
      )
      // Rows the server rejected plus rows skipped for validation errors
      setResult({
        ...outcome,
        failed: [...validation.errors, ...outcome.failed].sort((a, b) => a.line - b.line),
      })
      setStep('done')
      toast.success(`Imported ${outcome.created + outcome.updated} rows`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Import failed')
    }
  }

  const dataRows = records.length - 1
  const canImport =
    validation !== null &&
    validation.valid.length > 0 &&
    (validation.errors.length === 0 || validOnly)

  const footer = {
    file: (
      <Button variant="ghost" size="sm" onClick={onClose}>
        Cancel
      </Button>
    ),
    map: (
      <>
        <Button variant="ghost" size="sm" onClick={() => setStep('file')}>
          Back
        </Button>
        <Button size="sm" disabled={missingRequired.length > 0} onClick={() => setStep('preview')}>
          Preview
        </Button>
      </>
    ),
    preview: (
      <>
        <Button variant="ghost" size="sm" onClick={() => setStep('map')}>
          Back
        </Button>
        <Button
          loading={importCsv.isPending}
          size="sm"
          disabled={!canImport || importCsv.isPending}
          onClick={() => void runImport()}
        >
          {importCsv.isPending ? 'Importing…' : `Import ${validation?.valid.length ?? 0} rows`}
        </Button>
      </>
    ),
    done: (
      <Button size="sm" onClick={onClose}>
        Done
      </Button>
    ),
  }[step]

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Import ${config.title.toLowerCase()}`}
      description={fileName || 'CSV, UTF-8'}
      size="xl"
      footer={footer}
    >
      {step === 'file' && (
        <div className="flex flex-col gap-4">
          <label
            htmlFor={fileId}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-muted/40 px-4 py-10 text-center focus-within:ring-2 focus-within:ring-primary/50 hover:bg-muted"
          >
            <Upload className="size-6 text-muted-foreground" aria-hidden />
            <span className="text-sm font-medium">Choose a CSV file</span>
            <span className="text-xs text-muted-foreground">
              The first row must contain column headers.
            </span>
            <input
              id={fileId}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void readFile(file)
              }}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Columns: {targets.map(([label]) => label).join(', ')}. Existing codes are updated, new
              codes are added.
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => downloadTemplate(config)}
            >
              <FileDown className="size-3.5" aria-hidden />
              Download template
            </Button>
          </div>
        </div>
      )}

      {step === 'map' && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            {dataRows} data rows found. Match each field to a column in your file.
          </p>
          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {targets.map(([label, field]) => {
              const required = requiredFields.has(field)
              const selectId = `${fileId}-${field}`
              return (
                <div key={label} className="flex items-center justify-between gap-3">
                  <label htmlFor={selectId} className="min-w-0 text-xs font-medium">
                    {label}
                    {required && <span className="text-critical"> *</span>}
                  </label>
                  <select
                    id={selectId}
                    value={columnMap[label] ?? ''}
                    onChange={(e) => setColumnMap((m) => ({ ...m, [label]: e.target.value }))}
                    aria-invalid={(required && !columnMap[label]) || undefined}
                    className="h-8 w-44 shrink-0 rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/50 aria-invalid:border-critical"
                  >
                    <option value="">— Don’t import —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              )
            })}
          </div>
          {missingRequired.length > 0 && (
            <p role="alert" className="text-xs font-medium text-critical">
              Map the required fields: {missingRequired.map(([label]) => label).join(', ')}
            </p>
          )}
        </div>
      )}

      {step === 'preview' && validation && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-live="polite">
            <span>{dataRows} rows</span>
            <span className="inline-flex items-center gap-1">
              <CircleCheck className="size-3.5 text-good" aria-hidden />
              {validation.valid.length} valid
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleAlert className="size-3.5 text-critical" aria-hidden />
              {validation.errors.length} with errors
            </span>
          </div>

          <div className="overflow-auto rounded-lg border">
            <table className="w-full text-xs">
              <caption className="sr-only">First {PREVIEW_ROWS} rows</caption>
              <thead className="bg-muted/60 text-left text-muted-foreground">
                <tr>
                  <th className="px-2 py-1.5 font-medium">Line</th>
                  <th className="px-2 py-1.5 font-medium">Check</th>
                  {targets
                    .filter(([label]) => columnMap[label])
                    .slice(0, 4)
                    .map(([label]) => (
                      <th key={label} className="px-2 py-1.5 font-medium whitespace-nowrap">
                        {label}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {records.slice(1, PREVIEW_ROWS + 1).map((row) => {
                  const reason = errorsByLine.get(row.line)
                  return (
                    <tr
                      key={row.line}
                      className={cn('border-t align-top', reason && 'bg-critical/5')}
                    >
                      <td className="px-2 py-1.5 tabular-nums">{row.line}</td>
                      <td className="px-2 py-1.5">
                        {reason ? (
                          <span className="text-critical">{reason}</span>
                        ) : (
                          <span className="text-good">OK</span>
                        )}
                      </td>
                      {targets
                        .filter(([label]) => columnMap[label])
                        .slice(0, 4)
                        .map(([label]) => (
                          <td key={label} className="max-w-48 truncate px-2 py-1.5">
                            {row.cells[headers.indexOf(columnMap[label]!)] ?? ''}
                          </td>
                        ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {validation.errors.length > 0 && (
            <div className="flex flex-col gap-2 rounded-lg border border-critical/30 bg-critical/5 p-3">
              <p className="text-xs font-semibold">Rows with errors</p>
              <ul className="max-h-32 overflow-y-auto text-xs">
                {validation.errors.map((e) => (
                  <li key={e.line}>
                    <span className="font-medium tabular-nums">Line {e.line}:</span> {e.reason}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={validOnly}
                    onChange={(e) => setValidOnly(e.target.checked)}
                    className="size-3.5 accent-primary"
                  />
                  Import valid rows only (skip {validation.errors.length})
                </label>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => downloadErrors(validation.errors)}
                >
                  <FileDown className="size-3.5" aria-hidden />
                  Download error file
                </Button>
              </div>
            </div>
          )}
          {validation.valid.length === 0 && (
            <p role="alert" className="text-xs font-medium text-critical">
              No valid rows to import.
            </p>
          )}
        </div>
      )}

      {step === 'done' && result && (
        <div className="flex flex-col gap-3 text-sm" aria-live="polite">
          <p>
            <strong>{result.created}</strong> added, <strong>{result.updated}</strong> updated,{' '}
            <strong>{result.failed.length}</strong> not imported.
          </p>
          {result.failed.length > 0 && (
            <>
              <ul className="max-h-40 overflow-y-auto rounded-lg border p-3 text-xs">
                {result.failed.map((e) => (
                  <li key={e.line}>
                    <span className="font-medium tabular-nums">Line {e.line}:</span> {e.reason}
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                size="sm"
                className="h-8 self-start text-xs"
                onClick={() => downloadErrors(result.failed)}
              >
                <FileDown className="size-3.5" aria-hidden />
                Download error file
              </Button>
            </>
          )}
        </div>
      )}
    </Dialog>
  )
}
