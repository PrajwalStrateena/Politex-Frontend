import { Check, Eye, EyeOff, X } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/apiClient'
import { useAuthMutations, useMe } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { cn } from '@/lib/utils'

const MIN = 10

/** Current + new + confirm. Used for the forced first-sign-in change and from the account menu. */
export function ChangePasswordForm({
  onDone,
  submitLabel = 'Change password',
}: {
  onDone?: () => void
  submitLabel?: string
}) {
  const id = useId()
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

  const field = (
    key: string,
    label: string,
    value: string,
    set: (v: string) => void,
    auto: string,
  ) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-${key}`} className="text-xs font-medium">
        {label}
      </label>
      <input
        id={`${id}-${key}`}
        type={show ? 'text' : 'password'}
        autoComplete={auto}
        value={value}
        onChange={(e) => set(e.target.value)}
        className={cn(inputClass, 'h-10')}
      />
    </div>
  )

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {field('current', 'Current password', current, setCurrent, 'current-password')}
      {field('next', 'New password', next, setNext, 'new-password')}
      {field('confirm', 'Type the new password again', confirm, setConfirm, 'new-password')}
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="inline-flex items-center gap-1.5 self-start text-xs text-muted-foreground hover:text-foreground"
      >
        {show ? (
          <EyeOff className="size-3.5" aria-hidden />
        ) : (
          <Eye className="size-3.5" aria-hidden />
        )}
        {show ? 'Hide passwords' : 'Show passwords'}
      </button>
      <ul className="grid gap-1 text-xs sm:grid-cols-2" aria-label="Password rules">
        {rules.map((r) => (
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
      {error && (
        <p role="alert" className="rounded-lg bg-critical/10 px-3 py-2 text-sm text-critical">
          {error}
        </p>
      )}
      <Button type="submit" disabled={!ready || changePassword.isPending}>
        {changePassword.isPending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
