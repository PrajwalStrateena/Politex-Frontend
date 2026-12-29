import { Check, Eye, EyeOff, X } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/apiClient'
import { useAuthMutations, useMe } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/form'
import { FieldShell, inputClass } from '@/features/masters/components/master-form-dialog'
import { cn } from '@/lib/utils'

const MIN = 10

/** Current + new + confirm, the rules as you type, and saving. Shared by the page form and the dialog. */
function useChangePassword(onDone?: () => void) {
  const me = useMe()
  const { changePassword } = useAuthMutations()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const local = (me.data?.email ?? '').split('@')[0]?.toLowerCase() ?? ''
  const rules = [
    { ok: next.length >= MIN, text: `At least ${MIN} characters` },
    {
      ok: next.length > 0 && !(local.length >= 4 && next.toLowerCase().includes(local)),
      text: 'Not your name or e-mail',
    },
    { ok: next.length > 0 && next !== current, text: 'Different from the current one' },
    { ok: confirm.length > 0 && confirm === next, text: 'Both new entries match' },
  ]
  const ready = current.length > 0 && rules.every((r) => r.ok)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready) return
    setError(null)
    try {
      await changePassword.mutateAsync({ current, next })
      toast.success('Password changed. Other devices have been signed out.')
      setCurrent('')
      setNext('')
      setConfirm('')
      onDone?.()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change the password')
    }
  }

  return {
    values: { current, next, confirm },
    setters: { current: setCurrent, next: setNext, confirm: setConfirm },
    show,
    setShow,
    rules,
    ready,
    error,
    submit,
    pending: changePassword.isPending,
  }
}

type PasswordState = ReturnType<typeof useChangePassword>

const FIELDS = [
  { key: 'current', label: 'Current password', auto: 'current-password' },
  { key: 'next', label: 'New password', auto: 'new-password' },
  { key: 'confirm', label: 'Type the new password again', auto: 'new-password' },
] as const

function PasswordFields({ state }: { state: PasswordState }) {
  const id = useId()
  return (
    <>
      {FIELDS.map((f) => (
        <FieldShell key={f.key} id={`${id}-${f.key}`} label={f.label} required>
          <input
            id={`${id}-${f.key}`}
            type={state.show ? 'text' : 'password'}
            autoComplete={f.auto}
            value={state.values[f.key]}
            onChange={(e) => state.setters[f.key](e.target.value)}
            className={inputClass}
          />
        </FieldShell>
      ))}
      <button
        type="button"
        onClick={() => state.setShow((s) => !s)}
        className="inline-flex items-center gap-1.5 self-start text-xs text-muted-foreground hover:text-foreground"
      >
        {state.show ? (
          <EyeOff className="size-3.5" aria-hidden />
        ) : (
          <Eye className="size-3.5" aria-hidden />
        )}
        {state.show ? 'Hide passwords' : 'Show passwords'}
      </button>
      <ul className="grid gap-1 text-xs sm:grid-cols-2" aria-label="Password rules">
        {state.rules.map((r) => (
          <li
            key={r.text}
            className={cn(
              'flex items-center gap-1.5',
              r.ok ? 'text-good' : 'text-muted-foreground',
            )}
          >
            {r.ok ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <X className="size-3.5" aria-hidden />
            )}
            {r.text}
          </li>
        ))}
      </ul>
      <FormError>{state.error}</FormError>
    </>
  )
}

/** The forced change at first sign-in: a full-width form with its own button. */
export function ChangePasswordForm({
  onDone,
  submitLabel = 'Change password',
}: {
  onDone?: () => void
  submitLabel?: string
}) {
  const state = useChangePassword(onDone)
  return (
    <form onSubmit={state.submit} className="flex flex-col gap-4" noValidate>
      <PasswordFields state={state} />
      <Button loading={state.pending} type="submit" disabled={!state.ready || state.pending}>
        {state.pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}

/** From the account menu: the same fields in the standard dialog, Cancel and Save in the footer. */
export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const state = useChangePassword(onClose)
  const formId = useId()
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Change password"
      description="Your other devices will be signed out."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={state.pending}
            type="submit"
            form={formId}
            size="sm"
            disabled={!state.ready || state.pending}
          >
            {state.pending ? 'Saving…' : 'Change password'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={state.submit} className="flex flex-col gap-4" noValidate>
        <PasswordFields state={state} />
      </form>
    </Dialog>
  )
}
