import { Check, KeyRound, Languages, LogOut, MapPin, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuthMutations, useMe } from '@/api/authApi'
import { Dialog } from '@/components/ui/dialog'
import { LANGUAGES, useLanguage, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { ChangePasswordForm } from './change-password-form'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

/** Header avatar: who is signed in, change password, sign out. */
export function AccountMenu() {
  const me = useMe()
  const navigate = useNavigate()
  const { logout } = useAuthMutations()
  const [open, setOpen] = useState(false)
  const [changing, setChanging] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { language, setLanguage } = useLanguage()
  const t = useT()

  // Screen readers and fonts follow the chosen language
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)
      )
        setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const user = me.data
  if (!user) return null

  const signOut = async () => {
    setOpen(false)
    await logout.mutateAsync().catch(() => undefined)
    navigate('/login', { replace: true })
  }

  return (
    <div ref={box} className="relative ml-1">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${user.name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-transparent hover:ring-accent/50 focus-visible:ring-accent focus-visible:outline-none"
      >
        {initials(user.name)}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-10 right-0 z-30 w-72 overflow-hidden rounded-xl border bg-card shadow-lg"
        >
          <div className="flex items-center gap-3 border-b p-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 border-b px-4 py-3 text-xs">
            <p className="flex items-center gap-2">
              <ShieldCheck className="size-3.5 text-muted-foreground" aria-hidden /> {user.roleName}
            </p>
            {user.geoScopeName && (
              <p className="flex items-center gap-2">
                <MapPin className="size-3.5 text-muted-foreground" aria-hidden /> Area:{' '}
                {user.geoScopeName}
              </p>
            )}
          </div>
          <fieldset className="border-b p-1.5">
            <legend className="flex items-center gap-2 px-3 pt-1 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              <Languages className="size-3.5" aria-hidden /> {t('language.label')}
            </legend>
            {LANGUAGES.map((l) => (
              <button
                key={l}
                type="button"
                role="menuitemradio"
                aria-checked={language === l}
                onClick={() => setLanguage(l)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-muted',
                  language === l && 'font-semibold',
                )}
              >
                <span lang={l}>{t(`language.${l}`)}</span>
                {language === l && <Check className="size-4 text-good" aria-hidden />}
              </button>
            ))}
          </fieldset>
          <div className="flex flex-col p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                setChanging(true)
              }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
            >
              <KeyRound className="size-4 text-muted-foreground" aria-hidden /> Change password
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void signOut()}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-critical hover:bg-critical/10"
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </div>
        </div>
      )}
      {changing && (
        <Dialog
          open
          onClose={() => setChanging(false)}
          title="Change password"
          size="sm"
          description="Your other devices will be signed out."
        >
          <ChangePasswordForm onDone={() => setChanging(false)} />
        </Dialog>
      )}
    </div>
  )
}
