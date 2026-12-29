import { useId, useState } from 'react'
import { toast } from 'sonner'
import { useComplaintMutations, type ComplaintDetail } from '@/api/complaintsApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { cn } from '@/lib/utils'

const PROMPTS: Record<string, { label: string; placeholder: string }> = {
  FORWARDED: {
    label: 'How was it sent?',
    placeholder: 'e.g. Letter no. 123 handed to the BDO office',
  },
  FOLLOW_UP: {
    label: 'What was done?',
    placeholder: 'e.g. Called the deputy engineer; work order expected Friday',
  },
  RESOLVED: {
    label: 'How was it resolved?',
    placeholder: 'e.g. Tanker started on 18 Dec; confirmed by the sarpanch',
  },
  CLOSED: {
    label: 'How was the citizen told?',
    placeholder: 'e.g. Called the citizen; they confirmed water is back',
  },
  OUT_OF_SCOPE: {
    label: 'Why is it outside our jurisdiction?',
    placeholder: 'e.g. Private land dispute; guided to the civil court',
  },
}

interface Props {
  complaint: ComplaintDetail
  status: { code: string; name: string; isOpen: boolean }
  onClose: () => void
}

/** Move a complaint to its next status. A remark is required when resolving or closing. */
export function StatusChangeDialog({ complaint, status, onClose }: Props) {
  const id = useId()
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { changeStatus } = useComplaintMutations()
  const prompt = PROMPTS[status.code] ?? { label: 'Remark', placeholder: '' }
  const required = !status.isOpen

  const submit = async () => {
    if (required && !note.trim()) {
      setError('Add a remark before resolving or closing')
      return
    }
    try {
      await changeStatus.mutateAsync({
        ticket: complaint.ticketNo,
        toStatus: status.code,
        note: note.trim() || undefined,
      })
      toast.success(`${complaint.ticketNo}: ${status.name}`)
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not change the status')
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={`${status.name}`}
      description={`${complaint.ticketNo} · now ${complaint.statusName}`}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={changeStatus.isPending}
            size="sm"
            onClick={submit}
            disabled={changeStatus.isPending}
          >
            {changeStatus.isPending ? 'Saving…' : `Mark ${status.name.toLowerCase()}`}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-xs font-medium">
          {prompt.label}
          {required && <span className="text-critical"> *</span>}
        </label>
        <textarea
          id={id}
          rows={3}
          value={note}
          onChange={(e) => {
            setNote(e.target.value)
            setError(null)
          }}
          placeholder={prompt.placeholder}
          aria-invalid={Boolean(error) || undefined}
          className={cn(inputClass, 'h-auto py-2')}
        />
        {error && <p className="text-[11px] font-medium text-critical">{error}</p>}
      </div>
    </Dialog>
  )
}
