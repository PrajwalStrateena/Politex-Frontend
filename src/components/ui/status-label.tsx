import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const tones = {
  good: 'text-good',
  warning: 'text-warning',
  critical: 'text-critical',
  neutral: 'text-muted-foreground',
} as const

export type StatusTone = keyof typeof tones

interface StatusLabelProps {
  icon: LucideIcon
  label: string
  tone: StatusTone
  className?: string
}

/** A status is always an icon + text label — color never carries meaning alone. */
export function StatusLabel({ icon: Icon, label, tone, className }: StatusLabelProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap', className)}>
      <Icon className={cn('size-3.5 shrink-0', tones[tone])} aria-hidden />
      {label}
    </span>
  )
}
