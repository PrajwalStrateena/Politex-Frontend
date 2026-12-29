import {
  ArrowRight,
  FilePlus2,
  MessageSquare,
  Paperclip,
  PencilLine,
  PhoneCall,
  Repeat,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import {
  useComplaintMutations,
  type ComplaintDetail,
  type NoteType,
  type TimelineEvent,
} from '@/api/complaintsApi'
import { Button } from '@/components/ui/button'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const EVENTS: Record<TimelineEvent['type'], { icon: LucideIcon; label: string }> = {
  CREATED: { icon: FilePlus2, label: 'Registered' },
  IMPORTED: { icon: FilePlus2, label: 'Imported' },
  STATUS_CHANGE: { icon: ArrowRight, label: 'Status' },
  ASSIGNED: { icon: UserCheck, label: 'Assigned' },
  NOTE: { icon: MessageSquare, label: 'Note' },
  FOLLOW_UP: { icon: Repeat, label: 'Follow-up' },
  CALL: { icon: PhoneCall, label: 'Call' },
  UPDATED: { icon: PencilLine, label: 'Edited' },
  ATTACHMENT: { icon: Paperclip, label: 'File' },
}

/** Everything that happened to a complaint, newest first, with a box to add a note or call. */
export function ComplaintTimeline({
  complaint,
  readOnly = false,
}: {
  complaint: ComplaintDetail
  /** Hide the entry box for roles that cannot add to the timeline */
  readOnly?: boolean
}) {
  const id = useId()
  const [type, setType] = useState<NoteType>('CALL')
  const [note, setNote] = useState('')
  const { addEvent } = useComplaintMutations()

  const add = async () => {
    if (!note.trim()) return
    try {
      await addEvent.mutateAsync({ ticket: complaint.ticketNo, type, note: note.trim() })
      setNote('')
      toast.success('Added to the timeline')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not add')
    }
  }

  return (
    <div className="flex flex-col">
      {!readOnly && (
        <form
          className="flex flex-col gap-2 border-b p-3"
          onSubmit={(e) => {
            e.preventDefault()
            void add()
          }}
        >
          <fieldset className="flex gap-1">
            <legend className="sr-only">Entry type</legend>
            {(
              [
                ['CALL', 'Call'],
                ['FOLLOW_UP', 'Follow-up'],
                ['NOTE', 'Note'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={type === value}
                onClick={() => setType(value)}
                className="rounded-md border px-2 py-1 text-xs aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {label}
              </button>
            ))}
          </fieldset>
          <label htmlFor={id} className="sr-only">
            What happened
          </label>
          <textarea
            id={id}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              type === 'CALL'
                ? 'Who you called and what they said'
                : type === 'FOLLOW_UP'
                  ? 'What was chased and the next date'
                  : 'Anything the next person should know'
            }
            className={cn(inputClass, 'h-auto py-2')}
          />
          <Button
            loading={addEvent.isPending}
            type="submit"
            size="sm"
            className="self-end"
            disabled={!note.trim() || addEvent.isPending}
          >
            {addEvent.isPending ? 'Adding…' : 'Add to timeline'}
          </Button>
        </form>
      )}

      <ol className="flex flex-col">
        {complaint.timeline.map((e) => {
          const meta = EVENTS[e.type] ?? EVENTS.NOTE
          const Icon = meta.icon
          return (
            <li key={e.id} className="flex gap-3 border-b px-3 py-2.5 last:border-0">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
                <Icon className="size-3.5 text-muted-foreground" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-xs">
                <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="font-medium">
                    {e.type === 'STATUS_CHANGE'
                      ? `${e.fromStatusName ?? '—'} → ${e.toStatusName}`
                      : meta.label}
                  </span>
                  <time
                    dateTime={e.createdAt}
                    className="text-[11px] text-muted-foreground tabular-nums"
                  >
                    {formatDateTime(e.createdAt)}
                  </time>
                </p>
                {e.note && (
                  <p className="break-words whitespace-pre-line text-muted-foreground">{e.note}</p>
                )}
                {e.createdByName && (
                  <p className="text-[11px] text-muted-foreground">by {e.createdByName}</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
