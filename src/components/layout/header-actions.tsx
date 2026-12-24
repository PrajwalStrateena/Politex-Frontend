import { ThemeToggle } from '@/components/ui/theme-toggle'
import { AccountMenu } from '@/features/auth'
import { CommandPalette } from '@/features/search/command-palette'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { useNow } from '@/hooks/use-now'

const clock = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

/** Right side of the app header. Search (Ctrl+K), notifications and the account menu. */
export function HeaderActions() {
  const now = useNow()

  return (
    <>
      <CommandPalette />

      <span className="hidden items-center gap-1.5 px-2 font-mono text-xs text-muted-foreground tabular-nums sm:flex">
        <span className="size-1.5 animate-pulse rounded-full bg-good" aria-hidden />
        LIVE {clock.format(now)}
      </span>

      <ThemeToggle />

      <NotificationBell />

      <AccountMenu />
    </>
  )
}
