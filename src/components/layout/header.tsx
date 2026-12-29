import { Menu } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  title: string
  /** Shown before the title as a breadcrumb, e.g. the menu section */
  section?: string
  onMenuClick?: () => void
  /** Right-hand slot: search, notifications, user menu… */
  actions?: ReactNode
}

/** Sticky top bar: menu toggle, breadcrumb title and an actions slot. */
export function Header({ title, section, onMenuClick, actions }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-card/75 px-4 shadow-[0_1px_0_oklch(1_0_0/0.6),0_6px_20px_-14px_oklch(0.25_0.06_266/0.25)] backdrop-blur-xl backdrop-saturate-150 sm:px-6">
      {onMenuClick && (
        <Button variant="ghost" size="icon" onClick={onMenuClick} aria-label="Toggle menu">
          <Menu className="size-4" />
        </Button>
      )}
      <p className="flex min-w-0 items-center gap-1.5 text-sm">
        {section && (
          <>
            <span className="hidden text-muted-foreground sm:inline">{section}</span>
            <span className="hidden text-muted-foreground sm:inline" aria-hidden>
              /
            </span>
          </>
        )}
        <span className="truncate font-semibold">{title}</span>
      </p>
      {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
    </header>
  )
}
