import { FileScan, Upload } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { usePermissions } from '@/api/authApi'
import { useDocConfig, useDocuments, useDocumentMutations, type DocType } from '@/api/documentsApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { DocumentView } from '@/features/documents/components/document-view'
import { DOC_TYPE_LABEL, rupees, STATUS_LABEL } from '@/features/documents/labels'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDateTime, number } from '@/lib/format'

const TYPE_HELP: Record<DocType, string> = {
  VOTER_ROLL:
    'One part of the electoral roll (मतदार यादी) as downloaded from the CEO website. Saved as campaign data, kept apart from complaints.',
  FORM20:
    'The booth-wise result sheet of an election. Checked against the declared result in Election history.',
  TABLE:
    'Any other table: beneficiary lists, scheme lists, office replies. Downloaded as Excel; not saved into Politex.',
}

function UploadPanel() {
  const ids = { type: useId(), election: useId(), file: useId(), twice: useId() }
  const config = useDocConfig()
  const { upload } = useDocumentMutations()
  const navigate = useNavigate()
  const [docType, setDocType] = useState<DocType>('FORM20')
  const [electionId, setElectionId] = useState<number | null>(null)
  const [doubleCheck, setDoubleCheck] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const types = config.data?.types ?? []
  const chosen = types.find((t) => t.code === docType)
  const elections = (config.data?.elections ?? []).filter((e) => e.type === 'AC')

  const onUpload = () => {
    if (!file) return
    upload.mutate(
      { file, docType, electionId: docType === 'FORM20' ? electionId : null, doubleCheck },
      {
        onSuccess: (doc) => void navigate(`/documents/${doc.id}`),
        onError: (error) => toast.error(error.message),
      },
    )
  }

  return (
    <Panel title="Read a PDF" code="PDF">
      <div className="flex flex-col gap-4 p-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-xs text-muted-foreground">What is in the PDF?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {types.map((t) => (
              <label
                key={t.code}
                className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:bg-primary/5 ${t.available ? '' : 'opacity-60'}`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name={ids.type}
                    value={t.code}
                    checked={docType === t.code}
                    onChange={() => setDocType(t.code)}
                  />
                  {t.name}
                </span>
                <span className="text-xs text-muted-foreground">{TYPE_HELP[t.code]}</span>
                <span className="text-xs">
                  {t.available
                    ? `Read by ${t.provider} ${t.private ? '(on this computer)' : '(cloud)'}`
                    : 'No AI model is set up for this'}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {chosen?.personal && chosen.private && (
          <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
            This holds people's names, so it is read only by the model on this computer. That model
            is slow and makes mistakes on scanned Marathi (expect many records to check). For real
            rolls, switch on a paid cloud plan (AI_CLOUD_FOR_CITIZEN_DATA=true in the backend
            settings).
          </p>
        )}

        <div className="flex flex-wrap items-end gap-3">
          {docType === 'FORM20' && (
            <label
              htmlFor={ids.election}
              className="flex flex-col gap-1 text-xs text-muted-foreground"
            >
              Election
              <select
                id={ids.election}
                className={`${inputClass} w-56`}
                value={electionId ?? ''}
                onChange={(e) => setElectionId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">Choose later</option>
                {elections.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.year} Assembly – {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label htmlFor={ids.file} className="flex flex-col gap-1 text-xs text-muted-foreground">
            PDF file (up to {config.data?.maxPages ?? '…'} pages, {config.data?.maxMb ?? '…'} MB)
            <input
              id={ids.file}
              type="file"
              accept="application/pdf,.pdf"
              className={`${inputClass} w-80 pt-1.5`}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <label htmlFor={ids.twice} className="flex max-w-sm items-start gap-2 text-xs">
            <input
              id={ids.twice}
              type="checkbox"
              aria-label="Read twice"
              className="mt-0.5"
              checked={doubleCheck}
              onChange={(e) => setDoubleCheck(e.target.checked)}
            />
            <span>
              <span className="font-medium">Read twice</span>
              <span className="block text-muted-foreground">
                Scanned pages are read a second time at another resolution; any field the two
                readings disagree on is flagged. Doubles the cost, catches most misread letters.
              </span>
            </span>
          </label>
        </div>
        <div>
          <Button
            loading={upload.isPending}
            disabled={!file || !chosen?.available || upload.isPending}
            onClick={onUpload}
          >
            <Upload className="size-4" aria-hidden />
            {upload.isPending ? 'Uploading…' : 'Upload and see the cost'}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Nothing is sent to an AI model until you press Read on the next screen.
          </p>
        </div>
      </div>
    </Panel>
  )
}

function History() {
  const list = useDocuments()
  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-xs text-muted-foreground">
          <tr className="border-b text-left">
            <th className="px-4 py-2.5 font-medium">File</th>
            <th className="px-4 py-2.5 font-medium">Type</th>
            <th className="px-4 py-2.5 font-medium">Pages</th>
            <th className="px-4 py-2.5 font-medium">Records</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 font-medium">Cost</th>
            <th className="px-4 py-2.5 font-medium">Uploaded</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {list.data?.length ? (
            list.data.map((d) => (
              <tr key={d.id} className="hover:bg-muted/50">
                <td className="px-4 py-2.5 font-medium">
                  <Link to={`/documents/${d.id}`} className="underline-offset-2 hover:underline">
                    {d.fileName}
                  </Link>
                </td>
                <td className="px-4 py-2.5">{DOC_TYPE_LABEL[d.docType]}</td>
                <td className="px-4 py-2.5 tabular-nums">{d.pageCount}</td>
                <td className="px-4 py-2.5 tabular-nums">
                  {number.format(d.records)}
                  {d.toCheck > 0 && (
                    <span className="ml-1 text-xs text-critical">
                      ({number.format(d.toCheck)} to check)
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  {STATUS_LABEL[d.status]}
                  {d.savedRows !== null && ` (${number.format(d.savedRows)} rows)`}
                </td>
                <td className="px-4 py-2.5 tabular-nums">{d.costInr ? rupees(d.costInr) : '—'}</td>
                <td className="px-4 py-2.5 text-xs whitespace-nowrap text-muted-foreground">
                  {formatDateTime(d.createdAt)}
                  {d.uploadedByName && <span className="block">{d.uploadedByName}</span>}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                {list.isPending ? (
                  <Loader variant="inline" />
                ) : list.isError ? (
                  `Could not load the list. ${list.error.message}`
                ) : (
                  'No PDFs read yet.'
                )}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Document reader: a PDF (voter roll part, Form 20, any table) read into data, checked by the office, then saved
 * or downloaded as Excel.
 */
export function DocumentsPage() {
  const { id } = useParams()
  const { can } = usePermissions()
  if (!can('documents.read'))
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Your role does not allow reading documents. Ask the office coordinator.
      </p>
    )
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <FileScan className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Document reader</h1>
          <p className="text-sm text-muted-foreground">
            PDFs to checked data: voter rolls, Form 20 results, any table. Scanned Marathi too.
          </p>
        </div>
      </div>
      {id ? (
        <DocumentView id={Number(id)} />
      ) : (
        <>
          <UploadPanel />
          <History />
        </>
      )}
    </div>
  )
}
