import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useRef, type ReactNode } from 'react'
import { useForm, type FieldValues, type Resolver, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/api/apiClient'
import { useMasterMutations, useMasterOptions, type MasterRecord } from '@/api/mastersApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useTerm } from '@/lib/i18n/terms'
import { cn, readPath } from '@/lib/utils'
import type { MasterConfig, MasterField } from '../types'

export type FormMode = 'add' | 'edit' | 'duplicate'

interface MasterFormDialogProps {
  config: MasterConfig
  mode: FormMode
  /** Record being edited or duplicated */
  record?: MasterRecord
  /** Prefilled values for a new record, e.g. { parentId, level } */
  defaults?: Record<string, unknown>
  /** Fields shown but not editable (e.g. the parent when adding a child) */
  locked?: string[]
  title?: string
  onClose: () => void
}

// shadcn/ui input: shared by every form field and filter in the app
export const inputClass =
  'h-9 w-full min-w-0 rounded-md border bg-card px-3 text-sm shadow-xs transition-[color,border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 read-only:bg-muted/60 aria-invalid:border-critical aria-invalid:ring-critical/15'

/** Turn a record into form values: strings for inputs, arrays for checkboxes. */
function toFormValues(config: MasterConfig, source: Record<string, unknown>, mode: FormMode) {
  const values: Record<string, unknown> = {}
  for (const field of config.fields) {
    if (field.type === 'cascading-select') {
      for (const level of field.levels) values[level.name] = source[level.name] ?? ''
      continue
    }
    const value = readPath(source, field.name)
    if (field.type === 'language-pair') {
      const name = (value ?? {}) as Record<string, string>
      values[field.name] = { en: name.en ?? '', hi: name.hi ?? '', mr: name.mr ?? '' }
    } else if (field.type === 'switch') {
      values[field.name] = value === undefined ? true : Boolean(value)
    } else if (field.type === 'multi-select') {
      values[field.name] = Array.isArray(value) ? value : []
    } else if (field.type === 'tags') {
      values[field.name] = Array.isArray(value) ? value.join(', ') : (value ?? '')
    } else {
      values[field.name] = value === undefined || value === null ? '' : String(value)
    }
  }
  if (mode === 'duplicate') values.code = ''
  return values
}

/** Add / Edit / Duplicate dialog generated from the master's `fields`, validated with its zod schema. */
export function MasterFormDialog({
  config,
  mode,
  record,
  defaults = {},
  locked = [],
  title,
  onClose,
}: MasterFormDialogProps) {
  const formId = useId()
  const { create, update } = useMasterMutations(config.key)
  const form = useForm<FieldValues>({
    resolver: zodResolver(config.schema as never) as unknown as Resolver<FieldValues>,
    defaultValues: toFormValues(config, { ...defaults, ...record }, mode),
  })
  const tt = useTerm()
  const singular = config.title.replace(/s$/, '').toLowerCase()

  const submit = form.handleSubmit(async (values) => {
    try {
      if (mode === 'edit' && record) {
        await update.mutateAsync({ id: record.id, input: values })
        toast.success(`Saved ${String(values.code ?? record.code)}`)
      } else {
        const saved = await create.mutateAsync(values)
        toast.success(`Added ${saved.code}`)
      }
      onClose()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'DUPLICATE_CODE') {
        form.setError('code', { message: error.message })
      } else {
        toast.error(error instanceof Error ? error.message : 'Could not save')
      }
    }
  })

  // English reads "Add complaint category"; Marathi and Hindi name the master, then the action
  const action = mode === 'edit' ? 'Edit' : mode === 'duplicate' ? 'Duplicate' : 'Add'
  const heading =
    title ??
    (tt(action) === action ? `${action} ${singular}` : `${tt(config.title)} – ${tt(action)}`)

  return (
    <Dialog
      open
      onClose={onClose}
      title={heading}
      description={mode === 'edit' ? record?.code : config.description && tt(config.description)}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {tt('Cancel')}
          </Button>
          <Button
            loading={form.formState.isSubmitting}
            type="submit"
            form={formId}
            size="sm"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? tt('Saving…') : tt('Save')}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {config.fields.map((field) => (
          <FormField
            key={field.name}
            field={field}
            form={form}
            readOnly={
              locked.includes(field.name) || (mode === 'edit' && Boolean(field.readOnlyOnEdit))
            }
          />
        ))}
      </form>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Field renderers
// ---------------------------------------------------------------------------

interface FieldProps {
  field: MasterField
  form: UseFormReturn<FieldValues>
  readOnly: boolean
}

function errorOf(form: UseFormReturn<FieldValues>, name: string) {
  const error = readPath(form.formState.errors, name) as { message?: string } | undefined
  return error?.message
}

interface FieldShellProps {
  id: string
  label: string
  required?: boolean
  help?: string
  error?: string
  wide?: boolean
  /** Use a <fieldset> for groups of inputs */
  group?: boolean
  children: ReactNode
}

export function FieldShell({
  id,
  label,
  required,
  help,
  error,
  wide,
  group,
  children,
}: FieldShellProps) {
  const caption = (
    <>
      {label}
      {required && (
        <span className="text-critical" aria-hidden>
          {' '}
          *
        </span>
      )}
    </>
  )
  const body = (
    <>
      {children}
      {help && !error && (
        <p id={`${id}-help`} className="text-[11px] text-muted-foreground">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-[11px] font-medium text-critical">
          {error}
        </p>
      )}
    </>
  )
  const className = cn('flex min-w-0 flex-col gap-1.5', wide && 'sm:col-span-2')

  return group ? (
    <fieldset className={className}>
      <legend className="mb-1.5 text-xs font-medium">{caption}</legend>
      {body}
    </fieldset>
  ) : (
    <div className={className}>
      <label htmlFor={id} className="text-xs font-medium">
        {caption}
      </label>
      {body}
    </div>
  )
}

function describedBy(id: string, help?: string, error?: string) {
  return error ? `${id}-error` : help ? `${id}-help` : undefined
}

function FormField({ field, form, readOnly }: FieldProps) {
  const tt = useTerm()
  const id = useId()
  const error = errorOf(form, field.name)
  const a11y = {
    id,
    'aria-invalid': Boolean(error) || undefined,
    'aria-required': field.required || undefined,
    'aria-describedby': describedBy(id, field.help, error),
  }
  const shell = {
    id,
    label: tt(field.label),
    required: field.required,
    help: field.help && tt(field.help),
    error,
    wide: field.wide,
  }

  switch (field.type) {
    case 'hidden':
      return <input type="hidden" {...form.register(field.name)} />

    case 'text':
    case 'number':
    case 'date':
    case 'tags':
      return (
        <FieldShell {...shell}>
          <input
            {...a11y}
            {...form.register(field.name)}
            type={field.type === 'tags' ? 'text' : field.type}
            inputMode={field.type === 'number' ? 'numeric' : undefined}
            readOnly={readOnly}
            className={inputClass}
          />
        </FieldShell>
      )

    case 'textarea':
      return (
        <FieldShell {...shell}>
          <textarea
            {...a11y}
            {...form.register(field.name)}
            rows={3}
            readOnly={readOnly}
            className={cn(inputClass, 'h-auto py-2')}
          />
        </FieldShell>
      )

    case 'switch':
      return (
        <label className="flex items-center gap-2.5 self-end py-1.5 text-sm">
          <input
            type="checkbox"
            {...form.register(field.name)}
            disabled={readOnly}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-5 w-9 shrink-0 rounded-full bg-muted ring-1 ring-border transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-card after:shadow-card after:transition-transform peer-checked:after:translate-x-4"
          />
          {tt(field.label)}
        </label>
      )

    case 'select':
      return (
        <FieldShell {...shell}>
          <LockableSelect form={form} name={field.name} readOnly={readOnly} a11y={a11y}>
            <option value="">{tt('Select…')}</option>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {tt(o.label)}
              </option>
            ))}
          </LockableSelect>
        </FieldShell>
      )

    case 'multi-select':
      return (
        <FieldShell {...shell} group>
          <div className="grid gap-1.5 sm:grid-cols-2" aria-describedby={a11y['aria-describedby']}>
            {field.options.map((o) => (
              <label key={o.value} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  value={o.value}
                  disabled={readOnly}
                  {...form.register(field.name)}
                  className="size-3.5 accent-primary"
                />
                <span className="font-mono">{o.label}</span>
              </label>
            ))}
          </div>
        </FieldShell>
      )

    case 'async-select':
      return (
        <FieldShell {...shell}>
          <AsyncSelect
            form={form}
            name={field.name}
            source={field.source}
            filters={field.sourceFilters}
            readOnly={readOnly}
            a11y={a11y}
          />
        </FieldShell>
      )

    case 'cascading-select':
      return (
        <FieldShell {...shell} group>
          <div className="grid gap-3 sm:grid-cols-2">
            {field.levels.map((level, i) => {
              const parent = field.levels[i - 1]
              const parentValue = parent ? String(form.watch(parent.name) ?? '') : ''
              const levelId = `${id}-${level.name}`
              const levelError = errorOf(form, level.name)
              return (
                <div key={level.name} className="flex flex-col gap-1">
                  <label htmlFor={levelId} className="text-[11px] text-muted-foreground">
                    {level.label}
                  </label>
                  <AsyncSelect
                    form={form}
                    name={level.name}
                    source={level.source}
                    filters={{
                      ...level.sourceFilters,
                      ...(parent && level.parentFilter
                        ? { [level.parentFilter]: parentValue }
                        : {}),
                    }}
                    enabled={!parent || Boolean(parentValue)}
                    placeholder={
                      parent && !parentValue
                        ? `Choose ${parent.label.toLowerCase()} first`
                        : undefined
                    }
                    readOnly={readOnly}
                    onChange={() => {
                      for (const child of field.levels.slice(i + 1)) form.setValue(child.name, '')
                    }}
                    a11y={{
                      id: levelId,
                      'aria-invalid': Boolean(levelError) || undefined,
                      'aria-describedby': levelError ? `${levelId}-error` : undefined,
                    }}
                  />
                  {levelError && (
                    <p id={`${levelId}-error`} className="text-[11px] font-medium text-critical">
                      {levelError}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </FieldShell>
      )

    case 'language-pair':
      return (
        <FieldShell {...shell} group>
          <div className="grid gap-3 sm:grid-cols-3">
            {(['en', ...field.locales] as const).map((locale) => {
              const name = `${field.name}.${locale}`
              const localeId = `${id}-${locale}`
              const localeError = errorOf(form, name)
              return (
                <div key={locale} className="flex min-w-0 flex-col gap-1">
                  <label htmlFor={localeId} className="text-[11px] text-muted-foreground">
                    {{ en: 'English', hi: 'हिन्दी (Hindi)', mr: 'मराठी (Marathi)' }[locale]}
                  </label>
                  <input
                    id={localeId}
                    lang={locale}
                    aria-invalid={Boolean(localeError) || undefined}
                    aria-describedby={localeError ? `${localeId}-error` : undefined}
                    {...form.register(name)}
                    readOnly={readOnly}
                    className={inputClass}
                  />
                  {localeError && (
                    <p id={`${localeId}-error`} className="text-[11px] font-medium text-critical">
                      {localeError}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </FieldShell>
      )

    case 'template':
      return (
        <FieldShell {...shell}>
          <TemplateInput
            form={form}
            name={field.name}
            placeholders={field.placeholders}
            readOnly={readOnly}
            a11y={a11y}
          />
        </FieldShell>
      )
  }
}

type A11yProps = {
  id: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  'aria-describedby'?: string
}

interface LockableSelectProps {
  form: UseFormReturn<FieldValues>
  name: string
  readOnly: boolean
  a11y: A11yProps
  onChange?: () => void
  disabled?: boolean
  children: ReactNode
}

/** <select> can't be read-only: when locked, show it disabled and keep the value in a hidden input. */
function LockableSelect({
  form,
  name,
  readOnly,
  a11y,
  onChange,
  disabled,
  children,
}: LockableSelectProps) {
  if (readOnly) {
    return (
      <>
        <select
          {...a11y}
          value={String(form.getValues(name) ?? '')}
          disabled
          className={inputClass}
        >
          {children}
        </select>
        <input type="hidden" {...form.register(name)} />
      </>
    )
  }
  return (
    <select
      {...a11y}
      {...form.register(name, { onChange })}
      disabled={disabled}
      className={inputClass}
    >
      {children}
    </select>
  )
}

interface AsyncSelectProps {
  form: UseFormReturn<FieldValues>
  name: string
  source: string
  filters?: Record<string, string>
  enabled?: boolean
  placeholder?: string
  readOnly: boolean
  onChange?: () => void
  a11y: A11yProps
}

/** Select whose options come from another master */
export function AsyncSelect({
  form,
  name,
  source,
  filters,
  enabled = true,
  placeholder,
  readOnly,
  onChange,
  a11y,
}: AsyncSelectProps) {
  const options = useMasterOptions(source, filters, enabled)
  const current = String(form.watch(name) ?? '')

  return (
    <LockableSelect
      form={form}
      name={name}
      readOnly={readOnly}
      a11y={a11y}
      onChange={onChange}
      disabled={!enabled || options.isPending}
    >
      <option value="">
        {placeholder ??
          (enabled && options.isPending
            ? 'Loading…'
            : options.isError
              ? 'Could not load options'
              : 'Select…')}
      </option>
      {options.data?.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label} ({o.value})
        </option>
      ))}
      {/* Keep an inactive / not-yet-loaded current value selectable */}
      {current && options.data && !options.data.some((o) => o.value === current) && (
        <option value={current}>{current}</option>
      )}
    </LockableSelect>
  )
}

interface TemplateInputProps {
  form: UseFormReturn<FieldValues>
  name: string
  placeholders: string[]
  readOnly: boolean
  a11y: A11yProps
}

/** Message body with chips that insert placeholders at the cursor */
function TemplateInput({ form, name, placeholders, readOnly, a11y }: TemplateInputProps) {
  const textarea = useRef<HTMLTextAreaElement | null>(null)
  const { ref, ...field } = form.register(name)
  const body = String(form.watch(name) ?? '')

  const insert = (token: string) => {
    const el = textarea.current
    const start = el?.selectionStart ?? body.length
    const end = el?.selectionEnd ?? body.length
    form.setValue(name, body.slice(0, start) + token + body.slice(end), {
      shouldDirty: true,
      shouldValidate: true,
    })
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(start + token.length, start + token.length)
    })
  }

  return (
    <>
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="sr-only">Insert placeholder</legend>
        {placeholders.map((token) => (
          <button
            key={token}
            type="button"
            disabled={readOnly}
            onClick={() => insert(token)}
            className="rounded-full border border-dashed bg-muted/50 px-2 py-0.5 font-mono text-[11px] hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
          >
            {token}
          </button>
        ))}
      </fieldset>
      <textarea
        {...a11y}
        {...field}
        ref={(el) => {
          ref(el)
          textarea.current = el
        }}
        rows={4}
        readOnly={readOnly}
        className={cn(inputClass, 'h-auto py-2')}
      />
      <p className="text-right text-[11px] text-muted-foreground tabular-nums">
        {body.length} characters
      </p>
    </>
  )
}
