import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Pencil,
  RotateCcw,
  ScanLine,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  documentUrls,
  useDocRecords,
  useDocumentMutations,
  type DocDetail,
  type DocRecord,
  type Form20Data,
  type RecordStatus,
  type TableData,
  type VoterData,
} from '@/api/documentsApi'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { number } from '@/lib/format'

const PAGE_SIZE = 50
const RELATION = { FATHER: 'Father', HUSBAND: 'Husband', MOTHER: 'Mother', OTHER: 'Other' } as const
const STATUS_TEXT: Record<RecordStatus, string> = {
  CHECK: 'To check',
  OK: 'OK',
  EDITED: 'Corrected',
  SKIP: 'Left out',
}
const cell = 'px-2 py-1.5 align-top'
const small = `${inputClass} h-8 px-2`

type Draft = Record<string, unknown>

function draftOf(r: DocRecord): Draft {
  return JSON.parse(JSON.stringify(r.data)) as Draft
}

/** Columns of the review table for each document type */
function headings(doc: DocDetail): string[] {
  if (doc.docType === 'VOTER_ROLL')
    return ['Serial', 'EPIC', 'Name', 'Relative', 'House', 'Age', 'Gender']
  if (doc.docType === 'FORM20')
    return [
      'Row',
      'Polling station',
      ...(doc.summary?.candidates ?? []),
      'Valid',
      'Rejected',
      'NOTA',
      'Total',
    ]
  return doc.summary?.columns ?? []
}

function Value({ v }: { v: unknown }) {
  return v === null || v === undefined || v === '' ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <>{String(v)}</>
  )
}

function ShowCells({ doc, r }: { doc: DocDetail; r: DocRecord }) {
  if (doc.docType === 'VOTER_ROLL') {
    const d = r.data as VoterData
    return (
      <>
        <td className={`${cell} tabular-nums`}>
          <Value v={d.serial} />
        </td>
        <td className={`${cell} font-mono text-xs`}>
          <Value v={d.epic} />
        </td>
        <td className={`${cell} font-medium`}>
          <Value v={d.name} />
          {d.deleted && <span className="ml-1 text-xs text-critical">(deleted)</span>}
        </td>
        <td className={cell}>
          <span className="block text-xs text-muted-foreground">
            {d.relation ? RELATION[d.relation] : (d.relationLabel ?? '—')}
          </span>
          <Value v={d.relativeName} />
        </td>
        <td className={cell}>
          <Value v={d.houseNo} />
        </td>
        <td className={`${cell} tabular-nums`}>
          <Value v={d.age} />
        </td>
        <td className={cell}>
          <Value v={d.gender} />
        </td>
      </>
    )
  }
  if (doc.docType === 'FORM20') {
    const d = r.data as Form20Data
    const n = doc.summary?.candidates?.length ?? d.votes.length
    return (
      <>
        <td className={cell}>{d.kind}</td>
        <td className={cell}>
          <Value v={d.boothNo} />
        </td>
        {Array.from({ length: n }, (_, i) => (
          <td key={i} className={`${cell} text-right tabular-nums`}>
            <Value v={d.votes[i]} />
          </td>
        ))}
        {[d.totalValid, d.rejected, d.nota, d.total].map((v, i) => (
          <td key={`t${i}`} className={`${cell} text-right tabular-nums`}>
            <Value v={v} />
          </td>
        ))}
      </>
    )
  }
  const d = r.data as TableData
  const n = Math.max(doc.summary?.columns?.length ?? 0, d.cells.length)
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <td key={i} className={cell}>
          <Value v={d.cells[i]} />
        </td>
      ))}
    </>
  )
}

function EditCells({ doc, draft, set }: { doc: DocDetail; draft: Draft; set: (d: Draft) => void }) {
  const field = (key: string, width = 'w-24', numeric = false) => (
    <input
      aria-label={key}
      className={`${small} ${width}`}
      inputMode={numeric ? 'numeric' : undefined}
      value={(draft[key] as string | number | null) ?? ''}
      onChange={(e) => set({ ...draft, [key]: e.target.value })}
    />
  )
  if (doc.docType === 'VOTER_ROLL') {
    return (
      <>
        <td className={cell}>{field('serial', 'w-16', true)}</td>
        <td className={cell}>{field('epic', 'w-28')}</td>
        <td className={cell}>{field('name', 'w-40')}</td>
        <td className={cell}>
          <select
            aria-label="relation"
            className={`${small} mb-1 w-28`}
            value={(draft.relation as string) ?? ''}
            onChange={(e) => set({ ...draft, relation: e.target.value || null })}
          >
            <option value="">—</option>
            {Object.entries(RELATION).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {field('relativeName', 'w-40')}
        </td>
        <td className={cell}>{field('houseNo', 'w-16')}</td>
        <td className={cell}>{field('age', 'w-14', true)}</td>
        <td className={cell}>
          <select
            aria-label="gender"
            className={`${small} w-16`}
            value={(draft.gender as string) ?? ''}
            onChange={(e) => set({ ...draft, gender: e.target.value || null })}
          >
            <option value="">—</option>
            <option value="M">M</option>
            <option value="F">F</option>
            <option value="T">T</option>
          </select>
        </td>
      </>
    )
  }
  if (doc.docType === 'FORM20') {
    const n = doc.summary?.candidates?.length ?? 0
    const votes = (draft.votes as (number | string | null)[]) ?? []
    return (
      <>
        <td className={cell}>
          <select
            aria-label="row kind"
            className={`${small} w-24`}
            value={draft.kind as string}
            onChange={(e) => set({ ...draft, kind: e.target.value })}
          >
            <option value="booth">booth</option>
            <option value="postal">postal</option>
            <option value="total">total</option>
            <option value="other">other</option>
          </select>
        </td>
        <td className={cell}>{field('boothNo', 'w-20')}</td>
        {Array.from({ length: n }, (_, i) => (
          <td key={i} className={cell}>
            <input
              aria-label={`votes ${i + 1}`}
              className={`${small} w-20 text-right`}
              inputMode="numeric"
              value={votes[i] ?? ''}
              onChange={(e) => {
                const next = Array.from({ length: n }, (_, k) => votes[k] ?? null)
                next[i] = e.target.value
                set({ ...draft, votes: next })
              }}
            />
          </td>
        ))}
        {['totalValid', 'rejected', 'nota', 'total'].map((k) => (
          <td key={k} className={cell}>
            {field(k, 'w-20', true)}
          </td>
        ))}
      </>
    )
  }
  const cells = (draft.cells as (string | null)[]) ?? []
  const n = Math.max(doc.summary?.columns?.length ?? 0, cells.length)
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <td key={i} className={cell}>
          <input
            aria-label={`cell ${i + 1}`}
            className={`${small} w-32`}
            value={cells[i] ?? ''}
            onChange={(e) => {
              const next = Array.from({ length: n }, (_, k) => cells[k] ?? null)
              next[i] = e.target.value
              set({ ...draft, cells: next })
            }}
          />
        </td>
      ))}
    </>
  )
}

function SecondReading({ r }: { r: DocRecord }) {
  const second = (r.data as { secondReading?: Record<string, unknown> | null }).secondReading
  if (!second) return null
  return (
    <span className="block text-xs text-muted-foreground">
      2nd reading:{' '}
      {Object.entries(second)
        .map(([k, v]) => `${k} = ${Array.isArray(v) ? v.join(', ') : String(v ?? '—')}`)
        .join('; ')}
    </span>
  )
}

/** The records read from a document, flagged ones first, with the page beside them to compare. */
export function RecordReview({ doc }: { doc: DocDetail }) {
  const [show, setShow] = useState<'check' | 'all'>(doc.toCheck > 0 ? 'check' : 'all')
  const [page, setPage] = useState(0)
  const [pageNo, setPageNo] = useState<number | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState<Draft>({})
  const list = useDocRecords(doc.id, { show, page, pageSize: PAGE_SIZE })
  const m = useDocumentMutations()
  const locked = doc.status === 'SAVED' || doc.reading
  const rows = list.data?.rows ?? []
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const shownPage = pageNo ?? rows[0]?.pageNo ?? 1
  const columns = headings(doc)

  const [confirmAll, setConfirmAll] = useState(false)
  const acceptAll = () =>
    m.acceptAll.mutate(doc.id, {
      onSuccess: (r) => {
        setConfirmAll(false)
        toast.success(
          `${number.format(r.accepted)} records accepted as read` +
            (r.left
              ? `; ${number.format(r.left)} still need a serial number or a name (correct them or leave them out)`
              : '. Now press "Save to the Voter roll" below.'),
        )
      },
      onError: (error) => toast.error(error.message),
    })

  const decide = (r: DocRecord, status: RecordStatus, data?: Draft) =>
    m.editRecord.mutate(
      { id: doc.id, recordId: r.id, body: { status, data } },
      {
        onSuccess: () => setEditing(null),
        onError: (error) => toast.error(error.message),
      },
    )

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Panel
        title={`Records (${number.format(total)})`}
        code="REC"
        action={
          <div className="flex flex-wrap gap-1 text-xs">
            {doc.toCheck > 0 && !locked && (
              <Button size="sm" onClick={() => setConfirmAll(true)}>
                <CheckCheck className="size-3.5" aria-hidden /> Accept all as read
              </Button>
            )}
            {(['check', 'all'] as const).map((s) => (
              <Button
                key={s}
                size="sm"
                variant={show === s ? 'secondary' : 'ghost'}
                onClick={() => {
                  setShow(s)
                  setPage(0)
                }}
              >
                {s === 'check' ? `To check (${number.format(doc.toCheck)})` : 'All'}
              </Button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 text-xs text-muted-foreground">
              <tr className="border-b text-left">
                <th className="px-2 py-2 font-medium">Page</th>
                {columns.map((c, i) => (
                  <th key={`${c}-${i}`} className="px-2 py-2 font-medium">
                    {c}
                  </th>
                ))}
                <th className="px-2 py-2 font-medium">Problems</th>
                <th className="px-2 py-2 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.length ? (
                rows.map((r) => (
                  <tr
                    key={r.id}
                    className={`hover:bg-muted/40 ${r.status === 'SKIP' ? 'opacity-50' : ''} ${r.pageNo === shownPage ? 'bg-primary/5' : ''}`}
                    onClick={() => setPageNo(r.pageNo)}
                  >
                    <td className={`${cell} tabular-nums`}>{r.pageNo}</td>
                    {editing === r.id ? (
                      <EditCells doc={doc} draft={draft} set={setDraft} />
                    ) : (
                      <ShowCells doc={doc} r={r} />
                    )}
                    <td className={`${cell} max-w-64 text-xs`}>
                      {r.problems.length ? (
                        <ul className="text-critical">
                          {r.problems.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-muted-foreground">{STATUS_TEXT[r.status]}</span>
                      )}
                      <SecondReading r={r} />
                      {r.problems.length > 0 && r.status !== 'CHECK' && (
                        <span className="text-muted-foreground">{STATUS_TEXT[r.status]}</span>
                      )}
                    </td>
                    <td className={`${cell} whitespace-nowrap`}>
                      {locked ? null : editing === r.id ? (
                        <span className="flex gap-1">
                          <Button size="sm" onClick={() => decide(r, 'EDITED', draft)}>
                            <Check className="size-3.5" aria-hidden /> Save
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                            <X className="size-3.5" aria-label="Cancel" />
                          </Button>
                        </span>
                      ) : (
                        <span className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Correct"
                            onClick={() => {
                              setEditing(r.id)
                              setDraft(draftOf(r))
                              setPageNo(r.pageNo)
                            }}
                          >
                            <Pencil className="size-3.5" aria-label="Correct" />
                          </Button>
                          {r.status === 'CHECK' && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="It is right as read"
                                onClick={() => decide(r, 'OK')}
                              >
                                <Check className="size-3.5" aria-label="Accept" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Leave out"
                                onClick={() => decide(r, 'SKIP')}
                              >
                                <EyeOff className="size-3.5" aria-label="Leave out" />
                              </Button>
                            </>
                          )}
                          {r.status !== 'CHECK' &&
                            r.problems.length + (r.status === 'SKIP' ? 1 : 0) > 0 && (
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Undo: back to checking"
                                onClick={() => decide(r, 'CHECK')}
                              >
                                <RotateCcw className="size-3.5" aria-label="Undo" />
                              </Button>
                            )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={columns.length + 3}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    {list.isPending ? (
                      <Loader variant="inline" />
                    ) : show === 'check' ? (
                      'Nothing left to check.'
                    ) : (
                      'No records read yet.'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t p-2 text-sm">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft className="size-4" aria-hidden /> Previous
            </Button>
            <span className="text-muted-foreground">
              {page + 1} of {pages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= pages}
              onClick={() => setPage(page + 1)}
            >
              Next <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        )}
      </Panel>

      <div className="xl:sticky xl:top-4 xl:self-start">
        <Panel
          title={`Page ${shownPage} of ${doc.pageCount}`}
          code="PDF"
          action={
            <span className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                disabled={shownPage <= 1}
                onClick={() => setPageNo(shownPage - 1)}
              >
                <ChevronLeft className="size-4" aria-label="Previous page" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={shownPage >= doc.pageCount}
                onClick={() => setPageNo(shownPage + 1)}
              >
                <ChevronRight className="size-4" aria-label="Next page" />
              </Button>
              {!locked && (
                <Button
                  size="sm"
                  variant="ghost"
                  title="Read this page again (replaces its records)"
                  onClick={() =>
                    m.read.mutate(
                      { id: doc.id, pages: [shownPage] },
                      { onError: (error) => toast.error(error.message) },
                    )
                  }
                >
                  <ScanLine className="size-4" aria-hidden /> Read again
                </Button>
              )}
            </span>
          }
        >
          <a href={documentUrls.pageImage(doc.id, shownPage)} target="_blank" rel="noreferrer">
            <img
              src={documentUrls.pageImage(doc.id, shownPage)}
              alt={`Page ${shownPage} of ${doc.fileName}`}
              className="w-full bg-white"
              loading="lazy"
            />
          </a>
          {doc.pages[shownPage - 1]?.error && (
            <p className="p-3 text-xs text-critical">{doc.pages[shownPage - 1]?.error}</p>
          )}
        </Panel>
      </div>
      <ConfirmDialog
        open={confirmAll}
        title={`Accept all ${number.format(doc.toCheck)} records as read?`}
        message={
          <>
            Every record still to check is kept exactly as it was read, with its problems noted.
            Records without a serial number or a name stay in the list, because they cannot be saved
            that way: correct them or leave them out. This is recorded in the audit log.
          </>
        }
        confirmLabel="Accept all"
        busy={m.acceptAll.isPending}
        onConfirm={acceptAll}
        onClose={() => setConfirmAll(false)}
      />
    </div>
  )
}
