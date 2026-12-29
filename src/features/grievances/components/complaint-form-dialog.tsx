import { zodResolver } from '@hookform/resolvers/zod'
import { Sparkles } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { ApiError } from '@/api/apiClient'
import {
  useComplaintMutations,
  useComplaintsMeta,
  type ComplaintDetail,
  type ComplaintInput,
} from '@/api/complaintsApi'
import { aiService, useAiStatus, type AiSuggestion } from '@/api/aiApi'
import { useMasterOptions } from '@/api/mastersApi'
import { Button } from '@/components/ui/button'
import { AiSourceNote } from '@/features/ai/components/ai-draft-dialog'
import { FormSection } from '@/components/ui/form'
import { Dialog } from '@/components/ui/dialog'
import { Loader } from '@/components/ui/loader'
import {
  AsyncSelect,
  FieldShell,
  inputClass,
} from '@/features/masters/components/master-form-dialog'
import { nowIstInput, toIstInput } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PlaceSelect } from './place-select'

const optional = z.string().trim().optional()

const schema = z.object({
  categoryId: z.string().min(1, 'Choose a category'),
  departmentId: z.string().min(1, 'Choose the office'),
  priorityId: z.string().min(1, 'Choose a priority'),
  geoId: z.string().min(1, 'Choose the village or ward'),
  description: z
    .string()
    .trim()
    .min(10, 'Describe the complaint in at least 10 characters')
    .max(2000, 'At most 2,000 characters'),
  receivedAt: z.string().min(1, 'Enter when it was received'),
  languageCode: optional,
  // Required: a resolved complaint goes to Super Data, which is for calling the people helped
  citizenName: z.string().trim().min(2, "Enter the citizen's name"),
  citizenMobile: z
    .string()
    .trim()
    .min(1, 'Enter the mobile number')
    .refine(
      (v) =>
        // The API sends saved numbers masked (******1234); leaving it means "unchanged"
        /^\*{4,}\d{4}$/.test(v) ||
        /^(\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/.test(
          v.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d))),
        ),
      'Enter a 10-digit mobile number',
    ),
  assignedCadre: optional,
})

type Values = z.infer<typeof schema>

interface Props {
  /** Complaint being edited; omit to register a new one */
  complaint?: ComplaintDetail
  onClose: () => void
  onSaved?: (saved: ComplaintDetail) => void
}

const blankToNull = (v: string | undefined) => (v && v.trim() ? v.trim() : null)

/**
 * Register or edit a complaint. Waits for every dropdown's options first: a
 * <select> mounted before its options exist would lose its value (e.g. the
 * village when editing).
 */
export function ComplaintFormDialog(props: Props) {
  const queries = [
    useComplaintsMeta(),
    useMasterOptions('geography', { level: 'village' }),
    useMasterOptions('geography', { level: 'prabhag' }),
    useMasterOptions('geography', { level: 'ulb' }),
    useMasterOptions('department'),
    useMasterOptions('priority'),
    useMasterOptions('cadre'),
  ]
  const failed = queries.find((q) => q.isError)
  if (queries.every((q) => q.isSuccess)) return <ComplaintForm {...props} />
  return (
    <Dialog
      open
      onClose={props.onClose}
      size="xl"
      title={props.complaint ? `Edit ${props.complaint.ticketNo}` : 'Register a complaint'}
    >
      <p className={cn('text-sm', failed ? 'text-critical' : 'text-muted-foreground')}>
        {failed ? (
          `Could not load the form: ${failed.error?.message}`
        ) : (
          <Loader variant="inline" label="Loading the form…" />
        )}
      </p>
    </Dialog>
  )
}

function ComplaintForm({ complaint, onClose, onSaved }: Props) {
  const formId = useId()
  const id = useId()
  const meta = useComplaintsMeta()
  const { create, update } = useComplaintMutations()
  const [duplicate, setDuplicate] = useState<{ ticketNo: string; message: string } | null>(null)
  const editing = Boolean(complaint)

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: complaint
      ? {
          categoryId: complaint.category,
          departmentId: complaint.department,
          priorityId: complaint.priority,
          geoId: complaint.geo ?? '',
          description: complaint.description,
          receivedAt: toIstInput(complaint.receivedAt),
          languageCode: complaint.language ?? '',
          citizenName: complaint.citizenName ?? '',
          citizenMobile: complaint.citizenMobile ?? '',
          assignedCadre: complaint.assignedCadre ?? '',
        }
      : {
          categoryId: '',
          departmentId: '',
          priorityId: '',
          geoId: '',
          description: '',
          receivedAt: nowIstInput(),
          languageCode: 'MR',
          citizenName: '',
          citizenMobile: '',
        },
  })
  const { register, formState, setValue } = form
  const errors = formState.errors
  // The triage suggestion this form used: saved with the complaint so its outcome is recorded
  const [suggestionId, setSuggestionId] = useState<number | null>(null)

  // Picking a category fills in its default office and priority (staff can still change them)
  const onCategory = (value: string) => {
    const category = meta.data?.categories.find((c) => c.value === value)
    if (!category) return
    setValue('departmentId', category.departmentId, { shouldValidate: true })
    setValue('priorityId', category.priorityId, { shouldValidate: true })
  }

  const save = async (values: Values, force = false) => {
    const input: ComplaintInput = {
      categoryId: values.categoryId,
      departmentId: values.departmentId,
      priorityId: values.priorityId,
      geoId: values.geoId,
      description: values.description,
      receivedAt: values.receivedAt,
      languageCode: blankToNull(values.languageCode),
      citizenName: blankToNull(values.citizenName),
      citizenMobile: blankToNull(values.citizenMobile),
      assignedCadre: blankToNull(values.assignedCadre),
      force,
    }
    try {
      let saved: ComplaintDetail
      if (complaint) {
        const { force: _f, ...patch } = input
        void _f
        saved = await update.mutateAsync({ ticket: complaint.ticketNo, input: patch })
        toast.success(`Saved ${saved.ticketNo}`)
      } else {
        saved = await create.mutateAsync({ ...input, aiSuggestionId: suggestionId })
        toast.success(`Registered ${saved.ticketNo}`)
      }
      onSaved?.(saved)
      onClose()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'DUPLICATE') {
        const details = error.details as { ticketNo?: string } | undefined
        setDuplicate({ ticketNo: details?.ticketNo ?? '', message: error.message })
      } else {
        toast.error(error instanceof Error ? error.message : 'Could not save')
      }
    }
  }

  const submit = form.handleSubmit((values) => save(values))
  const saving = formState.isSubmitting || create.isPending || update.isPending
  const err = (name: keyof Values) => errors[name]?.message as string | undefined
  const a11y = (name: keyof Values) => ({
    id: `${id}-${name}`,
    'aria-invalid': Boolean(errors[name]) || undefined,
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
  })

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={editing ? `Edit ${complaint!.ticketNo}` : 'Register a complaint'}
      description={editing ? 'Changes are recorded on the complaint’s timeline.' : undefined}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} type="submit" form={formId} size="sm" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Register complaint'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-6">
        {duplicate && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-lg border border-warning bg-warning/10 p-3 text-sm"
          >
            <p>{duplicate.message}</p>
            <div className="flex flex-wrap gap-2">
              {duplicate.ticketNo && (
                <Link
                  to={`/grievances/${duplicate.ticketNo}`}
                  className="font-medium underline"
                  onClick={onClose}
                >
                  Open {duplicate.ticketNo}
                </Link>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={form.handleSubmit((values) => save(values, true))}
              >
                Save as a new complaint anyway
              </Button>
            </div>
          </div>
        )}

        <FormSection title="Complaint">
          <FieldShell id={`${id}-categoryId`} label="Category" required error={err('categoryId')}>
            <select
              {...a11y('categoryId')}
              {...register('categoryId', { onChange: (e) => onCategory(e.target.value) })}
              className={inputClass}
              disabled={meta.isPending}
            >
              <option value="">{meta.isPending ? 'Loading…' : 'Select…'}</option>
              {meta.data?.categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                  {c.labelMr ? ` · ${c.labelMr}` : ''}
                </option>
              ))}
            </select>
          </FieldShell>
          <FieldShell id={`${id}-geoId`} label="Village or ward" required error={err('geoId')}>
            <PlaceSelect {...a11y('geoId')} {...register('geoId')} />
          </FieldShell>
          <FieldShell
            id={`${id}-departmentId`}
            label="Government office"
            required
            error={err('departmentId')}
            help="Filled in from the category."
          >
            <AsyncSelect
              form={form as never}
              name="departmentId"
              source="department"
              readOnly={false}
              a11y={a11y('departmentId')}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-priorityId`}
            label="Priority"
            required
            error={err('priorityId')}
            help="Sets the due date (Critical 24 h … Low 120 h)."
          >
            <AsyncSelect
              form={form as never}
              name="priorityId"
              source="priority"
              readOnly={false}
              a11y={a11y('priorityId')}
            />
          </FieldShell>
          <FieldShell
            id={`${id}-description`}
            label="Complaint"
            required
            wide
            error={err('description')}
            help="In the citizen’s words: what, where exactly, since when, any reference numbers."
          >
            <textarea
              {...a11y('description')}
              {...register('description')}
              rows={4}
              lang="mr"
              className={cn(inputClass, 'h-auto py-2')}
            />
          </FieldShell>
          <AiSuggest
            describe={() => form.getValues('description')}
            onSuggest={(s) => {
              setSuggestionId(s.suggestionId)
              if (s.category) {
                setValue('categoryId', s.category, { shouldValidate: true })
                onCategory(s.category)
              }
              if (s.priority) setValue('priorityId', s.priority, { shouldValidate: true })
            }}
          />
          <FieldShell
            id={`${id}-receivedAt`}
            label="Complaint date"
            required
            error={err('receivedAt')}
          >
            <input
              {...a11y('receivedAt')}
              type="datetime-local"
              {...register('receivedAt')}
              max={nowIstInput()}
              className={inputClass}
            />
          </FieldShell>
          <FieldShell id={`${id}-languageCode`} label="Language">
            <select {...a11y('languageCode')} {...register('languageCode')} className={inputClass}>
              <option value="MR">Marathi</option>
              <option value="HI">Hindi</option>
              <option value="EN">English</option>
            </select>
          </FieldShell>
          <FieldShell
            id={`${id}-citizenName`}
            label="Citizen name"
            required
            error={err('citizenName')}
          >
            <input {...a11y('citizenName')} {...register('citizenName')} className={inputClass} />
          </FieldShell>
          <FieldShell
            id={`${id}-citizenMobile`}
            label="Mobile"
            required
            error={err('citizenMobile')}
            help="+91, spaces and Marathi digits are fine."
          >
            <input
              {...a11y('citizenMobile')}
              {...register('citizenMobile')}
              inputMode="tel"
              className={inputClass}
            />
          </FieldShell>
          <FieldShell id={`${id}-assignedCadre`} label="Karyakarta">
            <AsyncSelect
              form={form as never}
              name="assignedCadre"
              source="cadre"
              readOnly={false}
              a11y={a11y('assignedCadre')}
            />
          </FieldShell>
        </FormSection>
      </form>
    </Dialog>
  )
}

/**
 * "Suggest with AI": reads the complaint text and picks the category and priority (staff can change them).
 * Hidden when no AI model may see complaint text; the text goes only to a model on this computer unless the
 * office allowed cloud use (AI_CLOUD_FOR_CITIZEN_DATA).
 */
function AiSuggest({
  describe,
  onSuggest,
}: {
  describe: () => string
  onSuggest: (suggestion: AiSuggestion) => void
}) {
  const status = useAiStatus()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<AiSuggestion | null>(null)
  if (!status.data?.citizenData) return null

  const run = async () => {
    const text = describe().trim()
    if (text.length < 10) {
      toast.error('Type the complaint first (at least 10 characters).')
      return
    }
    setBusy(true)
    try {
      const suggestion = await aiService.suggest(text)
      setResult(suggestion)
      onSuggest(suggestion)
      if (!suggestion.category) toast.error('AI could not pick a category. Choose one yourself.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'AI could not answer')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5 sm:col-span-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => void run()}
        >
          <Sparkles className={cn('size-4 text-accent', busy && 'animate-pulse')} aria-hidden />
          {busy ? 'Reading the complaint…' : 'Suggest category and priority'}
        </Button>
        {result?.summary && !busy && (
          <p className="text-xs">
            <span className="font-medium">In short:</span> {result.summary}
            {result.confidence !== null && result.confidence !== undefined && (
              <span className="text-muted-foreground">
                {' '}
                · AI is {Math.round(result.confidence * 100)}% sure of the category
                {result.confidence < 0.6 ? ': check it' : ''}
              </span>
            )}
          </p>
        )}
      </div>
      {result && !busy && <AiSourceNote provider={result.provider} local={result.private} />}
    </div>
  )
}
