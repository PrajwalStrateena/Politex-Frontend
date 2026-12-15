import { Bell, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { useNow } from '@/hooks/use-now'

const clock = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

/** Right side of the app header. Search, notifications and user menu are placeholders. */
export function HeaderActions() {
  const now = useNow()

  return (
    <>
      <label className="relative mr-1 hidden md:block">
        <span className="sr-only">Search</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          placeholder="Search districts, people, news…"
          className="h-8 w-64 rounded-md border bg-background pr-12 pl-8 text-xs outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border bg-muted px-1 font-mono text-[10px] text-muted-foreground">
          Ctrl K
        </kbd>
      </label>

      <span className="hidden items-center gap-1.5 px-2 font-mono text-xs text-muted-foreground tabular-nums sm:flex">
        <span className="size-1.5 animate-pulse rounded-full bg-good" aria-hidden />
        LIVE {clock.format(now)}
      </span>

      <ThemeToggle />

      <Button
        variant="ghost"
        size="icon"
        aria-label="Notifications (3 unread)"
        className="relative"
      >
        <Bell className="size-4" />
        <span className="absolute top-2 right-2 size-1.5 rounded-full bg-critical" aria-hidden />
      </Button>

      <button
        type="button"
        aria-label="Account menu"
        className="ml-1 flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
      >
        CA
      </button>
    </>
  )
}
