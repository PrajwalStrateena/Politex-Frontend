import { useQueryClient } from '@tanstack/react-query'
import { KeyRound, LogOut } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ApiError, UNAUTHORIZED_EVENT } from '@/api/apiClient'
import { authKeys, useAuthMutations, useMe } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { ChangePasswordForm } from './change-password-form'

/**
 * Shows its children only to a signed-in user. Anyone else goes to /login and
 * comes back to the same page afterwards. A user with a one-time password must
 * choose their own first.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const me = useMe()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { logout } = useAuthMutations()

  // Any API call that comes back 401 (session ended elsewhere, timed out) re-checks the session
  useEffect(() => {
    const recheck = () => void queryClient.invalidateQueries({ queryKey: authKeys.me })
    window.addEventListener(UNAUTHORIZED_EVENT, recheck)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, recheck)
  }, [queryClient])

  if (me.error instanceof ApiError && me.error.isUnauthorized) {
    const next = location.pathname + location.search
    return (
      <Navigate to={next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`} replace />
    )
  }
  if (me.isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader size="lg" />
      </div>
    )
  }
  if (me.isError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm">{me.error.message}</p>
        <Button variant="outline" size="sm" onClick={() => void me.refetch()}>
          Try again
        </Button>
      </div>
    )
  }
  if (me.data.mustChangePassword) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-4">
        <div className="flex w-full max-w-md flex-col gap-5 rounded-2xl border bg-card p-6 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
              <KeyRound className="size-5" aria-hidden />
            </span>
            <div>
              <h1 className="text-lg font-semibold">Choose your own password</h1>
              <p className="text-sm text-muted-foreground">
                Welcome, {me.data.name}. Replace the one-time password you were given.
              </p>
            </div>
          </div>
          <ChangePasswordForm submitLabel="Save and continue" />
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="inline-flex items-center gap-1.5 self-center text-xs text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-3.5" aria-hidden /> Sign out
          </button>
        </div>
      </div>
    )
  }
  return <>{children}</>
}
