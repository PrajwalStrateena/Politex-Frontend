import { Copy, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuthMutations, type ResetPasswordResult } from '@/api/authApi'
import type { MasterRecord } from '@/api/mastersApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'

/**
 * Give a staff member a one-time password (first account set-up or a forgotten
 * password). It is shown once; they must choose their own when they sign in.
 */
export function ResetPasswordDialog({
  user,
  onClose,
}: {
  user: MasterRecord
  onClose: () => void
}) {
  const { resetPassword } = useAuthMutations()
  const [result, setResult] = useState<ResetPasswordResult | null>(null)
  const name = String(user.name ?? user.code)

  const run = async () => {
    try {
      setResult(await resetPassword.mutateAsync(user.code))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not reset the password')
    }
  }

  const copy = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.temporaryPassword)
      toast.success('Copied')
    } catch {
      toast.error('Copy failed: select the password and copy it')
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={result ? 'One-time password' : `Set a one-time password for ${name}`}
      description={String(user.email ?? '')}
      footer={
        result ? (
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              loading={resetPassword.isPending}
              size="sm"
              onClick={run}
              disabled={resetPassword.isPending}
            >
              <KeyRound className="size-4" aria-hidden />
              {resetPassword.isPending ? 'Creating…' : 'Create one-time password'}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/50 px-3 py-3">
            <code className="font-mono text-base font-semibold select-all">
              {result.temporaryPassword}
            </code>
            <Button variant="outline" size="sm" onClick={copy}>
              <Copy className="size-3.5" aria-hidden /> Copy
            </Button>
          </div>
          <p className="text-muted-foreground">{result.message}</p>
          <p className="text-xs text-muted-foreground">
            It will not be shown again. Do not send it by WhatsApp group or e-mail.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {name} will be signed out everywhere and must choose a new password at their next sign-in.
          Use this for a new account or a forgotten password.
        </p>
      )}
    </Dialog>
  )
}
