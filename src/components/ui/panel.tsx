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
        'flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-card',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-2 border-b bg-muted/50 px-4 py-2.5">
        <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
          {code && <Badge variant="soft">{code}</Badge>}
          {title}
        </h2>
        {action}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  )
}
