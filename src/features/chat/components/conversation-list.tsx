import { MessageSquarePlus, Search, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useT, type MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { Conversation } from '@/store/chat-store'
import { MODE_ICON } from '../lib'

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

function groupOf(iso: string): MessageKey {
  const days = Math.round((dayStart(new Date()) - dayStart(new Date(iso))) / 86_400_000)
  if (days <= 0) return 'chat.today'
  if (days === 1) return 'chat.yesterday'
  if (days < 7) return 'chat.previous7'
  return 'chat.older'
}

interface ConversationListProps {
  conversations: Conversation[]
  /** What the list holds, e.g. "Issue analysis chats" */
  heading: string
  activeId: string | null
  busy: boolean
  onNew: () => void
  onSelect: (id: string) => void
  onRemove: (id: string) => void
}

/** Past conversations of this browser session, newest first, grouped by day. */
export function ConversationList({
  conversations,
  heading,
  activeId,
  busy,
  onNew,
  onSelect,
  onRemove,
}: ConversationListProps) {
  const t = useT()
  const searchId = useId()
  const [search, setSearch] = useState('')
  const [removing, setRemoving] = useState<Conversation | null>(null)
  const needle = search.trim().toLowerCase()
  const shown = needle
    ? conversations.filter(
        (c) =>
          c.title.toLowerCase().includes(needle) ||
          c.turns.some((t) => t.content.toLowerCase().includes(needle)),
      )
    : conversations
  const groups = shown.reduce<[MessageKey, Conversation[]][]>((acc, c) => {
    const name = groupOf(c.updatedAt)
    const last = acc.at(-1)
    if (last && last[0] === name) last[1].push(c)
    else acc.push([name, [c]])
    return acc
  }, [])

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <Button onClick={onNew} disabled={busy} className="w-full justify-start">
        <MessageSquarePlus className="size-4" aria-hidden /> {t('chat.newChat')}
      </Button>
      <label htmlFor={searchId} className="relative">
        <span className="sr-only">{t('chat.searchChats')}</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          id={searchId}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('chat.searchChats')}
          className="h-8 w-full rounded-md border bg-background pr-2 pl-8 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
        />
      </label>
      <p className="flex items-center justify-between px-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {heading}
        <span className="tabular-nums">{conversations.length || ''}</span>
      </p>
      <nav
        aria-label={t('chat.conversations')}
        className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1"
      >
        {conversations.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t('chat.noChats')}</p>
        ) : shown.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">{t('chat.noMatch')}</p>
        ) : (
          groups.map(([name, items]) => (
            <div key={name} className="mb-3">
              <p className="px-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {t(name)}
              </p>
              <ul className="flex flex-col gap-0.5">
                {items.map((c) => {
                  const Icon = MODE_ICON[c.mode]
                  const active = c.id === activeId
                  return (
                    <li key={c.id} className="group relative">
                      <button
                        type="button"
                        disabled={busy}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => onSelect(c.id)}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-md py-2 pr-8 pl-2 text-left text-sm transition-colors disabled:cursor-not-allowed',
                          active
                            ? 'bg-card font-medium text-foreground shadow-xs ring-1 ring-border'
                            : 'text-muted-foreground hover:bg-card/70 hover:text-foreground',
                        )}
                      >
                        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="truncate">{c.title}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={t('chat.deleteChat', { title: c.title })}
                        disabled={busy}
                        onClick={() => setRemoving(c)}
                        className="absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-critical focus-visible:opacity-100"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </nav>
      <ConfirmDialog
        open={removing !== null}
        title={t('chat.deleteTitle')}
        message={removing ? t('chat.deleteMessage', { title: removing.title }) : ''}
        confirmLabel={t('chat.delete')}
        destructive
        onConfirm={() => {
          if (removing) onRemove(removing.id)
          setRemoving(null)
        }}
        onClose={() => setRemoving(null)}
      />
    </div>
  )
}
