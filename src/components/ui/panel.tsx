import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface PanelProps {
  title: string
  /** Short terminal-style mnemonic shown before the title, e.g. "POLL" */
  code?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

/** Terminal-style card: a mnemonic code, title bar and dense body. */
export function Panel({ title, code, action, className, children }: PanelProps) {
  return (
    <section
      aria-label={title}
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-card',
        className,
      )}
    >
      <header className="flex min-h-12 items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          {code && <Badge variant="soft">{code}</Badge>}
          {title}
        </h2>
        {action}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  )
}
