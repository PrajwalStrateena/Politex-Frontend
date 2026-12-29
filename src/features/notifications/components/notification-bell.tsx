import {
  Bell,
  BellRing,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  CheckCheck,
  Clock,
  MailOpen,
  PencilLine,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  useNotificationMutations,
  useNotifications,
  type AppNotification,
  type NotificationKind,
} from '@/api/notificationsApi'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { relativeTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const ICON: Record<NotificationKind, LucideIcon> = {
  INVITE_NEW: MailOpen,
  EVENT_ADDED: CalendarPlus,
  CHANGED: PencilLine,
  CANCELLED: CalendarX,
  ACCEPTED: CalendarCheck,
  DECLINED: CalendarX,
  REMINDER_DAY: CalendarClock,
  REMINDER_SOON: Clock,
}

/** Reminders stand out; the rest are plain */
const urgent = (n: AppNotification) => n.kind === 'REMINDER_SOON' || n.kind === 'CANCELLED'

const desktopSupported = () => typeof window !== 'undefined' && 'Notification' in window

/**
 * Header bell: unread count, the latest notifications (invitations, changes, reminders), mark read.
 * New unread ones arriving while the app is open show a toast, and a desktop notification when the
 * browser allows it and the tab is in the background.
 */
export function NotificationBell() {
  const list = useNotifications()
  const { markRead, markAllRead } = useNotificationMutations()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [permission, setPermission] = useState(() =>
    desktopSupported() ? Notification.permission : 'denied',
  )
  const box = useRef<HTMLDivElement>(null)
  /** Highest id already announced; null until the first load, which is never announced */
  const announced = useRef<number | null>(null)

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

  const items = list.data?.items
  useEffect(() => {
    if (!items) return
    const top = Math.max(0, ...items.map((n) => n.id))
    if (announced.current !== null) {
      const fresh = items.filter((n) => !n.read && n.id > announced.current!).reverse()
      for (const n of fresh.slice(-3)) {
        toast(n.title, {
          description: n.detail ?? undefined,
          action: n.link ? { label: 'Open', onClick: () => navigate(n.link!) } : undefined,
        })
        if (desktopSupported() && Notification.permission === 'granted' && document.hidden) {
          const desktop = new Notification(n.title, {
            body: n.detail ?? undefined,
            tag: `politex-${n.id}`,
          })
          desktop.onclick = () => {
            window.focus()
            if (n.link) navigate(n.link)
          }
        }
      }
    }
    announced.current = Math.max(announced.current ?? 0, top)
  }, [items, navigate])

  const unread = list.data?.unread ?? 0

  const openOne = (n: AppNotification) => {
    if (!n.read) markRead.mutate(n.id)
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  const askDesktop = async () => {
    if (!desktopSupported()) return
    setPermission(await Notification.requestPermission())
  }

  return (
    <div ref={box} className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={() => setOpen((o) => !o)}
        className="relative"
      >
        {unread ? <BellRing className="size-4" /> : <Bell className="size-4" />}
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 text-[10px] leading-none font-semibold text-on-accent tabular-nums"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Button>
      {open && (
        <section
          aria-label="Notifications"
          className="absolute top-10 right-0 z-30 flex max-h-[70dvh] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-card shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
            <p className="text-sm font-semibold">Notifications</p>
            <Button
              variant="ghost"
              size="sm"
              disabled={unread === 0 || markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck className="size-4" aria-hidden /> Mark all read
            </Button>
          </div>
          <ul className="flex-1 divide-y overflow-y-auto">
            {list.isError ? (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                Could not load notifications.
              </li>
            ) : items?.length ? (
              items.map((n) => {
                const Icon = ICON[n.kind] ?? Bell
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openOne(n)}
                      className={cn(
                        'flex w-full gap-3 px-4 py-2.5 text-left hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none',
                        !n.read && 'bg-primary/5',
                      )}
                    >
                      <Icon
                        className={cn(
                          'mt-0.5 size-4 shrink-0',
                          urgent(n) ? 'text-critical' : 'text-muted-foreground',
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm', !n.read && 'font-semibold')}>
                          {n.title}
                        </span>
                        {n.detail && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {n.detail}
                          </span>
                        )}
                        <span className="block text-[11px] text-muted-foreground">
                          {relativeTime(n.createdAt)}
                        </span>
                      </span>
                      {!n.read && (
                        <span
                          className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      )}
                    </button>
                  </li>
                )
              })
            ) : (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                {list.isPending ? (
                  <Loader variant="inline" />
                ) : (
                  'Nothing new. Invitations and event reminders appear here.'
                )}
              </li>
            )}
          </ul>
          {desktopSupported() && permission === 'default' && (
            <div className="border-t px-4 py-2.5 text-xs">
              <button
                type="button"
                className="font-medium text-primary underline-offset-2 hover:underline"
                onClick={() => void askDesktop()}
              >
                Turn on desktop notifications
              </button>
              <span className="text-muted-foreground">
                {' '}
                for reminders while this tab is in the background.
              </span>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
