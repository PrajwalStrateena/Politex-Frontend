import { Briefcase, Mic, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { agenda } from '../data/mock-data'
import type { AgendaItem } from '../types'

const kinds: Record<AgendaItem['kind'], { label: string; icon: typeof Users }> = {
  event: { label: 'Public event', icon: Users },
  media: { label: 'Media', icon: Mic },
  internal: { label: 'Internal', icon: Briefcase },
}

const toMinutes = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return h * 60 + m
}

/** Today's schedule; the next upcoming item is highlighted. */
export function AgendaPanel({ now }: { now: Date }) {
  const minutes = now.getHours() * 60 + now.getMinutes()
  const nextIndex = agenda.findIndex((item) => toMinutes(item.time) >= minutes)

  return (
    <ol className="divide-y">
      {agenda.map((item, i) => {
        const kind = kinds[item.kind]
        const Icon = kind.icon
        const past = nextIndex === -1 || i < nextIndex
        return (
          <li
            key={item.time}
            className={cn(
              'flex items-center gap-3 px-3 py-2',
              i === nextIndex && 'bg-primary/10',
              past && 'opacity-50',
            )}
          >
            <time className="font-mono text-xs tabular-nums">{item.time}</time>
            <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-label={kind.label} />
            <div className="min-w-0">
              <p className="truncate text-sm">{item.title}</p>
              <p className="truncate text-[11px] text-muted-foreground">{item.location}</p>
            </div>
            {i === nextIndex && (
              <span className="ml-auto rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                NEXT
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
