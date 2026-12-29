import { FileText, Image, Upload } from 'lucide-react'
import { useId, useRef } from 'react'
import { toast } from 'sonner'
import { attachmentUrl, useComplaintMutations, type ComplaintDetail } from '@/api/complaintsApi'
import { fileSize, formatDateTime } from '@/lib/format'
import { Spinner } from '@/components/ui/loader'

const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'
const MAX_MB = 10

/** Photos and letters on a complaint: list, open, upload. */
export function ComplaintAttachments({
  complaint,
  readOnly = false,
}: {
  complaint: ComplaintDetail
  /** Hide the upload button for roles that cannot attach files */
  readOnly?: boolean
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const { upload } = useComplaintMutations()

  const onFiles = async (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      if (file.size > MAX_MB * 1024 * 1024) {
        toast.error(`${file.name} is larger than ${MAX_MB} MB`)
        continue
      }
      try {
        await upload.mutateAsync({ ticket: complaint.ticketNo, file })
        toast.success(`Attached ${file.name}`)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : `Could not attach ${file.name}`)
      }
    }
    if (input.current) input.current.value = ''
  }

  return (
    <div className="flex flex-col">
      {complaint.attachments.length === 0 ? (
        <p className="px-3 py-3 text-xs text-muted-foreground">No files yet.</p>
      ) : (
        <ul className="divide-y">
          {complaint.attachments.map((a) => {
            const Icon = a.contentType.startsWith('image/') ? Image : FileText
            return (
              <li key={a.id} className="flex items-center gap-2 px-3 py-2 text-xs">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <a
                  href={attachmentUrl(complaint.ticketNo, a.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate font-medium underline-offset-2 hover:underline"
                >
                  {a.fileName}
                </a>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {fileSize(a.sizeBytes)} · {formatDateTime(a.uploadedAt)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {!readOnly && (
        <div className="border-t p-3">
          <input
            ref={input}
            id={id}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            onChange={(e) => void onFiles(e.target.files)}
          />
          <label
            htmlFor={id}
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 text-sm font-medium focus-within:ring-2 focus-within:ring-primary/50 hover:bg-muted"
          >
            {upload.isPending ? <Spinner /> : <Upload className="size-4" aria-hidden />}
            {upload.isPending ? 'Uploading…' : 'Attach photo or PDF'}
          </label>
          <p className="mt-1 text-[11px] text-muted-foreground">
            JPG, PNG, WebP or PDF, up to {MAX_MB} MB.
          </p>
        </div>
      )}
    </div>
  )
}
