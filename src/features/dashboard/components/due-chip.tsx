import { CalendarClock, Clock } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { duration } from '../lib'

/** Due date as words, always with an icon and text: red "Overdue 2 d" or neutral "in 3 h". */
export function DueChip({
  dueAt,
  overdue,
  now,
}: {
  dueAt: string | null
  overdue: boolean
  now: number
}) {
  const t = useT()
  const units = { min: t('unit.min'), h: t('unit.h'), d: t('unit.d') }
  if (!dueAt) return <span className="text-xs text-muted-foreground">{t('due.none')}</span>
  const ms = new Date(dueAt).getTime() - now
  const late = overdue || ms < 0
  const Icon = late ? Clock : CalendarClock
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        late ? 'bg-critical/10 text-critical' : 'bg-muted text-foreground',
      )}
    >
      <Icon className="size-3" aria-hidden />
      {late
        ? t('due.overdue', { time: duration(ms, units) })
        : t('due.in', { time: duration(ms, units) })}
    </span>
  )
}
