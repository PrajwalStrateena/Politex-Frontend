import { CircleCheck, OctagonAlert, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { alerts } from '../data/mock-data'
import type { AlertLevel } from '../types'

const levels: Record<AlertLevel, { label: string; icon: typeof CircleCheck; className: string }> = {
  critical: { label: 'Critical', icon: OctagonAlert, className: 'text-critical' },
  warning: { label: 'Warning', icon: TriangleAlert, className: 'text-warning' },
  good: { label: 'Update', icon: CircleCheck, className: 'text-good' },
}

export function AlertsPanel() {
  return (
    <ul className="divide-y">
      {alerts.map((alert) => {
        const level = levels[alert.level]
        const Icon = level.icon
        return (
          <li key={alert.title} className="flex gap-2.5 px-3 py-2.5">
            <Icon className={cn('mt-0.5 size-4 shrink-0', level.className)} aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="flex items-baseline justify-between gap-2 text-sm font-medium">
                <span>
                  <span className="sr-only">{level.label}: </span>
                  {alert.title}
                </span>
                <time className="font-mono text-[11px] font-normal text-muted-foreground">
                  {alert.time}
                </time>
              </p>
              <p className="text-xs text-muted-foreground">{alert.detail}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
