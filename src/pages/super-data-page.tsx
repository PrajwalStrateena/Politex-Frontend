import { ChevronLeft, ChevronRight, Download, Star } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { auditService } from '@/api/privacyApi'
import { superDataService, useSuperData, type SuperParams, type SuperRow } from '@/api/superDataApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { downloadCsv, toCsv } from '@/lib/csv'
import { formatDate, number } from '@/lib/format'
import { useLanguage } from '@/lib/i18n'

const PAGE_SIZE = 50
/** Rows per request when exporting (the API's maximum) */
const EXPORT_CHUNK = 200

const SOURCE_LABEL = {
  COMPLAINT: 'Complaint resolved',
  WORK: 'Work done',
  EVENT: 'Event invitation',
} as const
const day = (iso: string) => formatDate(`${iso}T00:00:00+05:30`)
const indiaToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)

/** Every row matching the filters (all pages), as a CSV download; the export is recorded in the audit log. */
async function exportCsv(filters: Omit<SuperParams, 'page' | 'pageSize'>) {
  const items: SuperRow[] = []
  for (let page = 0; ; page++) {
    const chunk = await superDataService.list({ ...filters, page, pageSize: EXPORT_CHUNK })
    items.push(...chunk.items)
    if (items.length >= chunk.total || chunk.items.length === 0) break
  }
  const rows: unknown[][] = [
    ['Name', 'Mobile', 'Source', 'What was done', 'Details', 'Date', 'Village', 'Ward'],
    ...items.map((r) => [
      r.name,
      r.mobile,
      SOURCE_LABEL[r.source],
      r.what,
      r.details,
      day(r.doneOn),
      r.place,
      r.ward,
    ]),
  ]
  downloadCsv(`super-data-${indiaToday()}`, toCsv(rows))
  const note = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
  await auditService.recordExport('super-data', items.length, note || undefined)
  return items.length
}

/**
 * Super Data: one ready-made contact list of everyone the office has helped (resolved complaints and work done).
 */
export function SuperDataPage() {
  const { language } = useLanguage()
  const ids = { search: useId(), source: useId(), from: useId(), to: useId() }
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
    source: get('source') || undefined,
    from: get('from') || undefined,
    to: get('to') || undefined,
  }
  const list = useSuperData({ ...filters, page, pageSize: PAGE_SIZE })
  const [exporting, setExporting] = useState(false)
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const onExport = async () => {
    setExporting(true)
    try {
      const count = await exportCsv(filters)
      toast.success(`Exported ${number.format(count)} people`)
    } catch (error) {
      toast.error(`Export failed. ${error instanceof Error ? error.message : ''}`)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
            <Star className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Super Data</h1>
            <p className="text-sm text-muted-foreground">
              {list.data ? `${number.format(total)} people helped` : <Loader variant="inline" />}
            </p>
          </div>
        </div>
        <Button
          loading={exporting}
          variant="outline"
          disabled={exporting || total === 0}
          onClick={() => void onExport()}
        >
          {!exporting && <Download className="size-4" aria-hidden />}{' '}
          {exporting ? 'Exporting…' : 'Export CSV'}
        </Button>
      </div>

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
            placeholder="Name, village or what was done"
            className={`${inputClass} w-56`}
            defaultValue={get('search')}
          />
        </label>
        <label htmlFor={ids.source} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Source
          <select
            id={ids.source}
            className={`${inputClass} w-48`}
            value={get('source')}
            onChange={(e) => set({ source: e.target.value || null })}
          >
            <option value="">Both</option>
            <option value="COMPLAINT">{SOURCE_LABEL.COMPLAINT}</option>
            <option value="WORK">{SOURCE_LABEL.WORK}</option>
            <option value="EVENT">{SOURCE_LABEL.EVENT}</option>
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
      </form>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Mobile</th>
              <th className="px-4 py-2.5 font-medium">What was done</th>
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 font-medium">Village / ward</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.isError ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  Could not load the list. {list.error.message}
                </td>
              </tr>
            ) : list.data?.items.length ? (
              list.data.items.map((r) => (
                <tr key={`${r.source}-${r.ref}`} className="align-top hover:bg-muted/50">
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 font-mono whitespace-nowrap tabular-nums">
                    {r.mobile ?? '—'}
                  </td>
                  <td className="max-w-md px-4 py-2.5">
                    <span className="text-xs text-muted-foreground">
                      {r.source === 'COMPLAINT' ? (
                        <Link
                          to={`/grievances/${r.ref}`}
                          className="underline-offset-2 hover:underline"
                        >
                          {SOURCE_LABEL.COMPLAINT} {r.ref}
                        </Link>
                      ) : r.source === 'EVENT' ? (
                        <Link
                          to={`/events?date=${r.doneOn}&event=${r.ref}`}
                          className="underline-offset-2 hover:underline"
                        >
                          {SOURCE_LABEL.EVENT}
                        </Link>
                      ) : (
                        SOURCE_LABEL.WORK
                      )}{' '}
                      · {(language === 'mr' && r.whatMr) || r.what}
                    </span>
                    <p className="line-clamp-2">{r.details}</p>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{day(r.doneOn)}</td>
                  <td className="px-4 py-2.5">
                    {(language === 'mr' && r.placeMr) || r.place || '—'}
                    {r.ward && r.ward !== r.place && (
                      <span className="block text-xs text-muted-foreground">{r.ward}</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  {list.isPending ? <Loader variant="inline" /> : 'Nobody matches.'}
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
    </div>
  )
}
