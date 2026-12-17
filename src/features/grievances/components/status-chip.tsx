import {
  Ban,
  CheckCheck,
  CircleCheck,
  CircleDot,
  Clock,
  PhoneCall,
  Send,
  type LucideIcon,
} from 'lucide-react'
import { StatusLabel, type StatusTone } from '@/components/ui/status-label'
import { cn } from '@/lib/utils'

const STATUS: Record<string, { icon: LucideIcon; tone: StatusTone }> = {
  NEW: { icon: CircleDot, tone: 'warning' },
  FORWARDED: { icon: Send, tone: 'neutral' },
  FOLLOW_UP: { icon: PhoneCall, tone: 'neutral' },
  RESOLVED: { icon: CircleCheck, tone: 'good' },
  CLOSED: { icon: CheckCheck, tone: 'good' },
  OUT_OF_SCOPE: { icon: Ban, tone: 'neutral' },
}

/** Workflow status as icon + text */
export function StatusChip({ code, name }: { code: string; name: string }) {
  const s = STATUS[code] ?? { icon: CircleDot, tone: 'neutral' as const }
  return <StatusLabel icon={s.icon} tone={s.tone} label={name} />
}

/** Red "Overdue" marker for open complaints past their due date */
export function OverdueChip({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded bg-critical/10 px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-critical',
        className,
      )}
    >
      <Clock className="size-3" aria-hidden />
      Overdue
    </span>
  )
}

const PRIORITY_TONE: Record<string, string> = {
  CRITICAL: 'bg-critical text-on-accent',
  HIGH: 'bg-warning/20 text-foreground',
  MEDIUM: 'bg-muted text-foreground',
  LOW: 'bg-muted text-muted-foreground',
}

export function PriorityChip({ code, name }: { code: string; name: string }) {
  return (
    <span
      className={cn(
        'inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap',
        PRIORITY_TONE[code] ?? 'bg-muted text-foreground',
      )}
    >
      {name}
    </span>
  )
}
