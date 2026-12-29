import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Play,
  RefreshCw,
  Save,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  documentUrls,
  useDocConfig,
  useDocument,
  useDocumentMutations,
  type DocDetail,
} from '@/api/documentsApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { number } from '@/lib/format'
import { DOC_TYPE_LABEL, rupees, STATUS_LABEL } from '../labels'
import { RecordReview } from './record-review'

const ROUTE_LABEL = { TEXT: 'with text', LEGACY: 'old Marathi font', IMAGE: 'scanned' } as const

function Facts({ doc }: { doc: DocDetail }) {
  const routes = Object.entries(doc.routes)
    .map(([route, n]) => `${n} ${ROUTE_LABEL[route as keyof typeof ROUTE_LABEL]}`)
    .join(', ')
  const read = doc.pagesDone > 0
  return (
    <dl className="grid gap-x-6 gap-y-2 p-4 text-sm sm:grid-cols-4">
      <div>
        <dt className="text-xs text-muted-foreground">Pages</dt>
        <dd>
          {doc.pageCount} ({routes})
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Read by</dt>
        <dd>
          {doc.estimate.provider ?? 'No model set up'}{' '}
          <span className="text-xs text-muted-foreground">
            {doc.estimate.private ? '(on this computer, free)' : '(cloud)'}
          </span>
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">
          {doc.status === 'UPLOADED' ? 'Estimated cost' : 'Cost so far'}
        </dt>
        <dd className="tabular-nums">
          {doc.status === 'UPLOADED'
            ? doc.estimate.private
              ? '₹0'
              : `about ${rupees(doc.estimate.costInr)} (${number.format(doc.estimate.calls)} calls)`
            : `${rupees(doc.costInr)} · ${number.format(doc.tokensIn + doc.tokensOut)} tokens`}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Read twice</dt>
        <dd>{doc.doubleCheck ? 'Yes' : 'No'}</dd>
      </div>
      {read && (
        <div className="sm:col-span-4">
          <dt className="text-xs text-muted-foreground">Records</dt>
          <dd className="tabular-nums">
            {number.format(Object.values(doc.statusCounts).reduce((a, b) => a + (b ?? 0), 0))} found
            ·{' '}
            <span className={doc.toCheck ? 'font-medium text-critical' : ''}>
              {number.format(doc.toCheck)} to check
            </span>
            {' · '}
            {number.format(doc.statusCounts.EDITED ?? 0)} corrected ·{' '}
            {number.format(doc.statusCounts.SKIP ?? 0)} left out
          </dd>
        </div>
      )}
    </dl>
  )
}

function Progress({ doc }: { doc: DocDetail }) {
  const done = doc.pagesDone + doc.pagesFailed
  const pct = Math.round((done / Math.max(1, doc.pageCount)) * 100)
  return (
    <div className="px-4 pb-4">
      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
        <span>
          Reading page {Math.min(done + 1, doc.pageCount)} of {doc.pageCount}
          {doc.estimate.private && ' (the model on this computer takes a minute or more per page)'}
        </span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Checks({ doc }: { doc: DocDetail }) {
  const checks = doc.summary?.checks ?? []
  if (!checks.length) return null
  return (
    <Panel title="Checks on the whole document" code="CHK">
      <ul className="divide-y text-sm">
        {checks.map((c) => (
          <li key={c.name} className="flex items-start gap-2 px-4 py-2.5">
            {c.ok ? (
              <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-label="Passed" />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0 text-critical" aria-label="Failed" />
            )}
            <span>
              <span className="font-medium">{c.name}</span>
              <span className="block text-xs text-muted-foreground">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {doc.docType === 'VOTER_ROLL' && (doc.summary?.joined || doc.summary?.sections?.length) ? (
        <div className="flex flex-col gap-2 border-t px-4 py-3 text-sm">
          {doc.summary?.joined ? (
            <p className="text-xs text-muted-foreground">
              {number.format(doc.summary.joined)} voters whose box was cut in two when the page was
              read in strips were joined back into one record each (serial and EPIC from the top
              half, the rest from the bottom half).
            </p>
          ) : null}
          {doc.summary?.sections?.length ? (
            <div>
              <p className="text-xs font-medium">Sections of this part, as they will be saved</p>
              <ul className="mt-1 flex flex-col gap-0.5 text-xs">
                {doc.summary.sections.map((sec) => (
                  <li key={sec.name} className="flex justify-between gap-4">
                    <span lang="mr">{sec.name}</span>
                    <span className="tabular-nums">{number.format(sec.voters)} voters</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </Panel>
  )
}

/** Form 20: each column of the sheet matched with a candidate of the election (suggested from the vote totals) */
function CandidateMatching({
  doc,
  mapping,
  setMapping,
}: {
  doc: DocDetail
  mapping: Record<number, number | null>
  setMapping: (m: Record<number, number | null>) => void
}) {
  const ids = useId()
  const config = useDocConfig()
  const { setElection } = useDocumentMutations()
  const summary = doc.summary
  const editable = doc.status !== 'SAVED' && !doc.reading
  if (!summary?.candidates?.length) return null
  const elections = (config.data?.elections ?? []).filter((e) => e.type === 'AC')
  return (
    <Panel title="Candidates on the sheet" code="F20">
      <div className="flex flex-col gap-3 p-4 text-sm">
        <label htmlFor={ids} className="flex flex-col gap-1 text-xs text-muted-foreground">
          Election this Form 20 belongs to
          <select
            id={ids}
            className={`${inputClass} w-64`}
            disabled={!editable}
            value={doc.electionId ?? ''}
            onChange={(e) =>
              e.target.value &&
              setElection.mutate(
                { id: doc.id, electionId: Number(e.target.value) },
                { onError: (error) => toast.error(error.message) },
              )
            }
          >
            <option value="">Choose…</option>
            {elections.map((e) => (
              <option key={e.id} value={e.id}>
                {e.year} Assembly – {e.name}
              </option>
            ))}
          </select>
        </label>
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b text-left">
              <th className="py-2 pr-4 font-medium">Column on the sheet</th>
              <th className="py-2 pr-4 font-medium">Votes read (all booths)</th>
              <th className="py-2 pr-4 font-medium">Candidate in Election history</th>
              <th className="py-2 font-medium">Declared votes</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {summary.candidates.map((name, column) => {
              const position = mapping[column] ?? null
              const candidate = doc.electionCandidates.find((c) => c.position === position)
              const total = summary.columnTotals?.[column] ?? 0
              return (
                <tr key={column}>
                  <td className="py-2 pr-4">{name}</td>
                  <td className="py-2 pr-4 tabular-nums">{number.format(total)}</td>
                  <td className="py-2 pr-4">
                    <select
                      aria-label={`Candidate for column ${name}`}
                      className={`${inputClass} w-60`}
                      disabled={!editable || !doc.electionCandidates.length}
                      value={position ?? ''}
                      onChange={(e) =>
                        setMapping({
                          ...mapping,
                          [column]: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    >
                      <option value="">Not matched</option>
                      {doc.electionCandidates.map((c) => (
                        <option key={c.position} value={c.position}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 tabular-nums">
                    {candidate ? (
                      <span
                        className={candidate.votes === total ? 'text-success' : 'text-critical'}
                      >
                        {number.format(candidate.votes)}
                        {candidate.votes === total
                          ? ' ✓ matches'
                          : ` (${total - candidate.votes > 0 ? '+' : ''}${number.format(total - candidate.votes)})`}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="text-xs text-muted-foreground">
          Matches are suggested from the vote totals, since the sheet may print names in Marathi.
          Totals that match the declared result exactly are the strongest proof the sheet was read
          right. A sheet with only some booths will not match.
        </p>
      </div>
    </Panel>
  )
}

export function DocumentView({ id }: { id: number }) {
  const doc = useDocument(id)
  const navigate = useNavigate()
  const m = useDocumentMutations()
  const partId = useId()
  // null: not typed, so the part number read from the PDF is used when every page agrees
  const [partNo, setPartNo] = useState<string | null>(null)
  const [acceptFailed, setAcceptFailed] = useState(false)
  const acceptId = useId()
  const [mappingEdits, setMappingEdits] = useState<Record<number, number | null> | null>(null)

  if (doc.isPending) return <Loader />
  if (doc.isError)
    return <p className="text-sm">Could not load the document. {doc.error.message}</p>
  const d = doc.data
  const summary = d.summary
  const mapping =
    mappingEdits ?? Object.fromEntries((summary?.mapping ?? []).map((x) => [x.column, x.position]))
  const saved = d.status === 'SAVED'
  const failedChecks = (summary?.checks ?? []).filter((c) => !c.ok).length
  const unread = d.pageCount - d.pagesDone
  const onError = (error: Error) => toast.error(error.message)
  const partAgreed = (summary?.checks ?? []).some(
    (c) => c.name.startsWith('Part number read the same') && c.ok,
  )
  const part = partNo ?? (partAgreed && summary?.partNo ? String(summary.partNo) : '')
  // Why Save cannot be pressed yet, in words
  const blocked =
    d.toCheck > 0
      ? `${number.format(d.toCheck)} records still need checking: correct them, accept them as they are, or leave them out.`
      : failedChecks > 0 && !acceptFailed
        ? 'A check on the whole document failed: look into it, then tick the box to save anyway.'
        : d.docType === 'VOTER_ROLL' && !part
          ? 'Enter the part number printed on the PDF.'
          : null

  const onSave = () => {
    const input =
      d.docType === 'VOTER_ROLL'
        ? {
            acceptFailedChecks: acceptFailed,
            partNo: part ? Number(part) : null,
          }
        : {
            acceptFailedChecks: acceptFailed,
            electionId: d.electionId,
            mapping: (summary?.candidates ?? []).map((_, column) => ({
              column,
              position: mapping[column] ?? null,
            })),
          }
    m.save.mutate(
      { id, input },
      {
        onSuccess: (r) => toast.success(`Saved ${number.format(r.savedRows ?? 0)} rows`),
        onError,
      },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/documents"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:underline"
          >
            <ArrowLeft className="size-3" aria-hidden /> All documents
          </Link>
          <h2 className="text-lg font-semibold">{d.fileName}</h2>
          <p className="text-sm text-muted-foreground">
            {DOC_TYPE_LABEL[d.docType]} · {STATUS_LABEL[d.status]}
            {saved && d.savedRows !== null && ` (${number.format(d.savedRows)} rows)`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.reading ? (
            <Button variant="outline" onClick={() => m.stop.mutate(id, { onError })}>
              <Square className="size-4" aria-hidden /> Stop
            </Button>
          ) : (
            !saved &&
            unread > 0 && (
              <Button
                disabled={m.read.isPending}
                onClick={() => m.read.mutate({ id }, { onError })}
              >
                <Play className="size-4" aria-hidden />
                {d.pagesDone ? `Read the ${unread} remaining pages` : 'Read'}
              </Button>
            )
          )}
          {!d.reading && !saved && d.pagesDone > 0 && (
            <Button
              variant="outline"
              disabled={m.check.isPending}
              onClick={() => m.check.mutate(id, { onError })}
            >
              <RefreshCw className="size-4" aria-hidden /> Run the checks again
            </Button>
          )}
          {d.pagesDone > 0 && (
            <Button variant="outline" onClick={() => window.open(documentUrls.export(id))}>
              <Download className="size-4" aria-hidden /> Excel
            </Button>
          )}
          {!saved && !d.reading && (
            <Button
              variant="ghost"
              onClick={() => {
                if (!window.confirm('Remove this document and everything read from it?')) return
                m.remove.mutate(id, { onSuccess: () => void navigate('/documents'), onError })
              }}
            >
              <Trash2 className="size-4" aria-hidden /> Remove
            </Button>
          )}
        </div>
      </div>

      <Panel title="Document" code="DOC">
        <Facts doc={d} />
        {d.reading && <Progress doc={d} />}
        {d.error && <p className="px-4 pb-4 text-sm text-critical">{d.error}</p>}
      </Panel>

      <Checks doc={d} />
      {d.docType === 'FORM20' && (
        <CandidateMatching doc={d} mapping={mapping} setMapping={setMappingEdits} />
      )}

      {d.pagesDone > 0 && <RecordReview doc={d} />}

      {saved && d.docType === 'VOTER_ROLL' && (
        <Panel title="Saved to the Voter roll" code="DONE">
          <div className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <p>
              {number.format(d.savedRows ?? 0)} voters of part {summary?.partNo ?? ''} are in the
              Voter roll, by section.
            </p>
            <Link
              to={`/voter-roll${summary?.partNo ? `?part=${summary.partNo}` : ''}`}
              className="font-medium underline"
            >
              Open the Voter roll
            </Link>
          </div>
        </Panel>
      )}

      {!saved && d.docType !== 'TABLE' && d.pagesDone > 0 && !d.reading && (
        <Panel title="Save into Politex" code="SAVE">
          <div className="flex flex-wrap items-end gap-3 p-4 text-sm">
            {d.docType === 'VOTER_ROLL' && (
              <label htmlFor={partId} className="flex flex-col gap-1 text-xs text-muted-foreground">
                Part number, as printed on the PDF
                <input
                  id={partId}
                  inputMode="numeric"
                  className={`${inputClass} w-32`}
                  placeholder="e.g. 99"
                  value={part}
                  onChange={(e) => setPartNo(e.target.value.replace(/\D/g, ''))}
                />
                {summary?.partNo && (
                  <span>
                    Read as {summary.partNo}: check it against the PDF.{' '}
                    {part !== String(summary.partNo) && (
                      <button
                        type="button"
                        className="font-medium text-foreground underline"
                        onClick={() => setPartNo(String(summary.partNo))}
                      >
                        Use {summary.partNo}
                      </button>
                    )}
                  </span>
                )}
              </label>
            )}
            {failedChecks > 0 && (
              <label htmlFor={acceptId} className="flex max-w-sm items-start gap-2 text-xs">
                <input
                  id={acceptId}
                  type="checkbox"
                  aria-label="I have looked into the failed checks"
                  className="mt-0.5"
                  checked={acceptFailed}
                  onChange={(e) => setAcceptFailed(e.target.checked)}
                />
                <span>
                  {failedChecks} check{failedChecks > 1 ? 's' : ''} on the whole document failed
                  (see above). I have read the affected pages again or checked them by hand; save
                  anyway. This is noted in the audit log.
                </span>
              </label>
            )}
            <Button disabled={Boolean(blocked)} loading={m.save.isPending} onClick={onSave}>
              {!m.save.isPending && <Save className="size-4" aria-hidden />}
              {d.docType === 'VOTER_ROLL' ? 'Save to the Voter roll' : 'Save'}
            </Button>
            <p
              className={`max-w-xl text-xs ${blocked ? 'font-medium text-critical' : 'text-muted-foreground'}`}
            >
              {blocked
                ? blocked
                : d.docType === 'VOTER_ROLL'
                  ? 'Replaces this part of the roll in the campaign data. Kept apart from complaints, Work done and Super Data.'
                  : 'Replaces the booth-wise results of this election.'}
            </p>
          </div>
        </Panel>
      )}
    </div>
  )
}
