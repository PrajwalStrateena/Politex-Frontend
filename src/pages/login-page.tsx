import {
  BellRing,
  Eye,
  EyeOff,
  Landmark,
  LockKeyhole,
  MapPinned,
  MessageSquareText,
} from 'lucide-react'
import { useId, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '@/api/apiClient'
import { useAuthMutations, useMe } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { cn } from '@/lib/utils'
import { usePublicProfile } from '@/api/referenceApi'

const POINTS = [
  {
    icon: MessageSquareText,
    text: 'Every complaint tracked by ward, with a due date and a timeline',
  },
  { icon: BellRing, text: 'Alerts when complaints rise in a village or go past their due date' },
]

/** /login — staff sign-in. Comes back to ?next= afterwards. */
export function LoginPage() {
  const id = useId()
  const profile = usePublicProfile()
  const points = profile.data?.villages
    ? [
        ...POINTS,
        {
          icon: MapPinned,
          text: `${profile.data.name}’s ${profile.data.villages} villages, offices and election history in one place`,
        },
      ]
    : POINTS
  const me = useMe()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { login } = useAuthMutations()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Only same-app paths, never another site
  const nextParam = params.get('next') ?? '/'
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/'

  if (me.data) return <Navigate to={next} replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await login.mutateAsync({ email: email.trim(), password })
      navigate(next, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in')
      setPassword('')
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-linear-to-br from-hero-from to-hero-to p-10 text-hero-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_1px_1px,var(--color-hero-foreground)_1px,transparent_0)] [background-size:18px_18px] opacity-[0.07]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -right-24 size-[28rem] rounded-full bg-accent/25 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent font-bold text-hero-from">
            P
          </span>
          <div>
            <p className="text-lg font-bold tracking-[0.2em]">POLITEX</p>
            <p className="text-xs opacity-70">Constituency office</p>
          </div>
        </div>
        <div className="relative flex max-w-lg flex-col gap-6">
          <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-accent/20 px-3 py-1 text-xs font-semibold text-accent ring-1 ring-accent/40">
            <Landmark className="size-3.5" aria-hidden /> Assembly constituency{' '}
            {profile.data?.acNumber ?? ''}
          </p>
          <h1 className="text-4xl leading-tight font-bold tracking-tight">
            {profile.data?.name ?? 'POLITEX'}{' '}
            {profile.data?.nameMr && (
              <span lang="mr" className="text-accent">
                {profile.data.nameMr}
              </span>
            )}
            <span className="mt-2 block text-2xl font-semibold opacity-90">
              Citizens’ complaints, followed through.
            </span>
          </h1>
          <ul className="flex flex-col gap-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm opacity-90">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-hero-foreground/10 ring-1 ring-hero-foreground/15">
                  <Icon className="size-4 text-accent" aria-hidden />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs opacity-60">
          For MLA office staff only. Every sign-in and change is recorded.
        </p>
      </section>

      <main className="flex min-w-0 items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary font-bold text-accent">
              P
            </span>
            <p className="text-lg font-bold tracking-[0.2em]">POLITEX</p>
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Sign in</h2>
            <p className="text-sm text-muted-foreground">
              Use the e-mail and password the office gave you.
            </p>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-email`} className="text-xs font-medium">
                E-mail
              </label>
              <input
                id={`${id}-email`}
                type="email"
                autoComplete="username"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn(inputClass, 'h-11')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-password`} className="text-xs font-medium">
                Password
              </label>
              <div className="relative">
                <input
                  id={`${id}-password`}
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(inputClass, 'h-11 pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-critical/10 px-3 py-2 text-sm text-critical">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={!email || !password || login.isPending}>
              <LockKeyhole className="size-4 text-accent" aria-hidden />
              {login.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            Forgot your password? Ask the office administrator to reset it. After 5 wrong attempts
            the account is locked for 15 minutes.
          </p>
        </div>
      </main>
    </div>
  )
}
