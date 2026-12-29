import { ArrowLeft, Eye, EyeOff, Lock, MessageSquareText, Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { aiService, useAiStatus } from '@/api/aiApi'
import { ApiError } from '@/api/apiClient'
import { usePermissions } from '@/api/authApi'
import { complaintsService, useComplaint, useComplaintsMeta } from '@/api/complaintsApi'
import { Button } from '@/components/ui/button'
import { Loader, Spinner } from '@/components/ui/loader'
import { Panel } from '@/components/ui/panel'
import { AiDraftDialog } from '@/features/ai/components/ai-draft-dialog'
import {
  ComplaintAttachments,
  ComplaintFormDialog,
  ComplaintTimeline,
  OverdueChip,
  PriorityChip,
  StatusChangeDialog,
  StatusChip,
} from '@/features/grievances'
import { useNow } from '@/hooks/use-now'
import { formatDateTime, relativeTime } from '@/lib/format'

/** /grievances/:ticket — one complaint: details, citizen, status actions, timeline, files */
export function ComplaintPage() {
  const { ticket } = useParams()
  const query = useComplaint(ticket)
  const meta = useComplaintsMeta()
  const now = useNow(60_000).getTime()
  const [params] = useSearchParams()
  const [editing, setEditing] = useState(() => params.get('edit') === '1')
  const [nextStatus, setNextStatus] = useState<{
    code: string
    name: string
    isOpen: boolean
  } | null>(null)
  const { can } = usePermissions()
  const [contact, setContact] = useState<{ mobile: string | null; address: string | null } | null>(
    null,
  )
  const [revealing, setRevealing] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const ai = useAiStatus()

  if (query.isPending) return <Loader />
  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.isNotFound
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-sm">
          {notFound ? `Complaint ${ticket} was not found.` : query.error.message}
        </p>
        <Link to="/grievances" className="text-sm font-medium underline">
          Back to grievances
        </Link>
      </div>
    )
  }

  const c = query.data
  const consent = meta.data?.consentOptions.find((o) => o.value === c.consentBasis)?.label

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/grievances"
        className="inline-flex items-center gap-1 self-start text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden /> All grievances
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-semibold">{c.ticketNo}</span>
            <StatusChip code={c.status} name={c.statusName} />
            <PriorityChip code={c.priority} name={c.priorityName} />
            {c.isOverdue && <OverdueChip />}
          </p>
          <h1 className="text-lg font-semibold tracking-tight">
            {c.categoryName} · {c.placeName ?? '—'}
            {c.placeNameMr && (
              <span className="font-normal text-muted-foreground"> ({c.placeNameMr})</span>
            )}
          </h1>
          <p className="text-xs text-muted-foreground">
            Received {formatDateTime(c.receivedAt)} via {c.sourceName}
            {c.isOpen && c.dueAt && (
              <>
                {' · '}
                <span className={c.isOverdue ? 'font-semibold text-critical' : ''}>
                  due {formatDateTime(c.dueAt)} ({relativeTime(c.dueAt, now)})
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ai.data?.citizenData && (
            <Button variant="outline" size="sm" onClick={() => setDrafting(true)}>
              <MessageSquareText className="size-3.5" aria-hidden /> Draft reply
            </Button>
          )}
          {can('grievances.assign') && (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="size-3.5" aria-hidden /> Edit
            </Button>
          )}
          {/* Forward / follow up need grievances.assign; resolve, close, reject need grievances.close */}
          {c.nextStatuses
            .filter((s) => can(s.isOpen ? 'grievances.assign' : 'grievances.close'))
            .map((s) => (
              <Button
                key={s.code}
                size="sm"
                variant={s.isOpen ? 'outline' : 'default'}
                onClick={() => setNextStatus(s)}
              >
                {s.code === 'FOLLOW_UP'
                  ? c.status === 'FOLLOW_UP'
                    ? 'Log follow-up'
                    : c.status === 'RESOLVED'
                      ? 'Reopen for follow-up'
                      : s.name
                  : s.name}
              </Button>
            ))}
        </div>
      </header>

      <div className="grid gap-3 lg:grid-cols-5">
        <div className="flex flex-col gap-3 lg:col-span-3">
          <Panel title="Complaint" code="CMP">
            <div className="flex flex-col gap-3 p-4 text-sm">
              <p
                lang={c.language?.toLowerCase() ?? undefined}
                className="break-words whitespace-pre-line"
              >
                {c.description}
              </p>
              {c.descriptionClean && c.descriptionClean !== c.description && (
                <p className="rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">
                  <span className="font-medium">Cleaned text: </span>
                  {c.descriptionClean}
                </p>
              )}
              <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                <Fact label="Village or ward">
                  {c.placeName ?? '—'}
                  {c.wardName && c.wardName !== c.placeName && ` (ward: ${c.wardName})`}
                </Fact>
                <Fact label="Place as said">{c.locationText ?? '—'}</Fact>
                <Fact label="Government office">{c.departmentName}</Fact>
                <Fact label="Office reference no.">{c.deptReferenceNo ?? '—'}</Fact>
                <Fact label="Office staff">{c.assignedUserName ?? 'Not assigned'}</Fact>
                <Fact label="Karyakarta">{c.assignedCadreName ?? 'Not assigned'}</Fact>
                {c.resolvedAt && <Fact label="Resolved">{formatDateTime(c.resolvedAt)}</Fact>}
                {c.closedAt && <Fact label="Closed">{formatDateTime(c.closedAt)}</Fact>}
                {c.resolutionRemarks && (
                  <Fact label="Resolution" wide>
                    {c.resolutionRemarks}
                  </Fact>
                )}
              </dl>
            </div>
          </Panel>

          <Panel title="Citizen" code="CTZ">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 p-4 text-xs sm:grid-cols-2">
              {c.consentBasis === 'NO_PERSONAL_DATA' ? (
                <Fact label="Citizen" wide>
                  Anonymous: no personal details recorded
                </Fact>
              ) : (
                <>
                  <Fact label="Name">{c.citizenName ?? '—'}</Fact>
                  <Fact label="Mobile">
                    <span className="font-mono tabular-nums">
                      {contact ? (contact.mobile ?? '—') : (c.citizenMobile ?? '—')}
                    </span>
                  </Fact>
                  <Fact label="Address" wide>
                    {contact ? (contact.address ?? '—') : c.hasContact ? 'Hidden' : '—'}
                  </Fact>
                  {c.hasContact && (
                    <div className="sm:col-span-2">
                      {can('pii.reveal') ? (
                        <button
                          type="button"
                          disabled={revealing}
                          onClick={async () => {
                            if (contact) return setContact(null)
                            setRevealing(true)
                            try {
                              setContact(await complaintsService.contact(c.ticketNo))
                            } catch (e) {
                              toast.error(
                                e instanceof Error ? e.message : 'Could not show the contact',
                              )
                            } finally {
                              setRevealing(false)
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                        >
                          {contact ? (
                            <EyeOff className="size-3" aria-hidden />
                          ) : revealing ? (
                            <Spinner size="xs" />
                          ) : (
                            <Eye className="size-3" aria-hidden />
                          )}
                          {contact ? 'Hide contact' : revealing ? 'Loading…' : 'Show contact'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Lock className="size-3" aria-hidden /> Your role cannot see the full
                          number or address.
                        </span>
                      )}
                      {can('pii.reveal') && !contact && (
                        <span className="ml-2 text-[11px] text-muted-foreground">
                          Each view is recorded.
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
              {c.consentBasis && (
                <Fact label="Consent" wide>
                  {consent ?? c.consentBasis}
                  {c.consentAt && ` · ${formatDateTime(c.consentAt)}`}
                  {c.noticeVersion && ` · notice ${c.noticeVersion}`}
                </Fact>
              )}
              {c.consentBasis && c.consentBasis !== 'NO_PERSONAL_DATA' && (
                <>
                  <Fact label="Updates by SMS / WhatsApp">
                    {c.consentUpdates === null ? 'Not asked' : c.consentUpdates ? 'Yes' : 'No'}
                  </Fact>
                  <Fact label="News from the office">
                    {c.consentNewsletter === null
                      ? 'Not asked'
                      : c.consentNewsletter
                        ? 'Yes'
                        : 'No'}
                  </Fact>
                </>
              )}
            </dl>
          </Panel>

          <Panel title="Files" code="DOC">
            <ComplaintAttachments complaint={c} readOnly={!can('grievances.assign')} />
          </Panel>
        </div>

        <Panel title="Timeline" code="LOG" className="lg:col-span-2">
          <ComplaintTimeline complaint={c} readOnly={!can('grievances.assign')} />
        </Panel>
      </div>

      {editing && <ComplaintFormDialog complaint={c} onClose={() => setEditing(false)} />}
      {drafting && (
        <AiDraftDialog
          title={`Reply to the citizen · ${c.ticketNo}`}
          description="A short status update for SMS or WhatsApp, written from this complaint. The citizen is not named."
          run={(language) => aiService.complaintReply(c.ticketNo, language)}
          share
          onClose={() => setDrafting(false)}
        />
      )}
      {nextStatus && (
        <StatusChangeDialog complaint={c} status={nextStatus} onClose={() => setNextStatus(null)} />
      )}
    </div>
  )
}

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  )
}
