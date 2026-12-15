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
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur">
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
        <span className="truncate font-medium">{title}</span>
      </p>
      {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
    </header>
  )
}
