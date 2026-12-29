import { ChevronDown, X } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Tip } from '@/components/ui/tooltip'
import type { NavItem, NavSection } from '@/config/navigation'
import { cn } from '@/lib/utils'

interface SidebarProps {
  sections: NavSection[]
  /** Items pinned to the bottom, e.g. Settings / Help */
  footerItems?: NavItem[]
  /** Brand shown at the top; `collapsedBrand` replaces it when collapsed */
  brand: ReactNode
  collapsedBrand?: ReactNode
  /** Shown at the bottom when the labels show, e.g. the office's constituency */
  footer?: ReactNode
  /** Desktop: icons-only mode */
  collapsed?: boolean
  /** Mobile: drawer visibility */
  mobileOpen?: boolean
  onMobileClose?: () => void
}

/**
 * Config-driven app sidebar. On large screens it is a sticky column that can
 * collapse to icons; below `lg` it becomes an off-canvas drawer.
 */
export function Sidebar({
  sections,
  footerItems = [],
  brand,
  collapsedBrand = brand,
  footer,
  collapsed = false,
  mobileOpen = false,
  onMobileClose,
}: SidebarProps) {
  // The mobile drawer always shows labels, whatever the desktop collapse state
  const iconsOnly = collapsed && !mobileOpen

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-foreground/40 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        aria-label="Main navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[translate,width] duration-200',
          'lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'lg:w-sidebar-collapsed' : 'lg:w-sidebar',
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-sidebar-border px-5',
            iconsOnly && 'justify-center px-0',
          )}
        >
          {iconsOnly ? collapsedBrand : brand}
          <button
            type="button"
            aria-label="Close menu"
            className="ml-auto rounded-md p-1 hover:bg-sidebar-accent lg:hidden"
            onClick={onMobileClose}
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 [scrollbar-width:thin] [scrollbar-color:var(--color-sidebar-border)_transparent] overflow-y-auto py-4">
          {sections.map((section) => (
            <div key={section.title} className="mb-5 px-3 last:mb-2">
              {iconsOnly ? (
                <div className="mx-3 mb-2 border-t border-sidebar-border" aria-hidden />
              ) : (
                <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">
                  {section.title}
                </p>
              )}
              <ul className="flex flex-col gap-1">
                {section.items.map((item) => (
                  <SidebarLink
                    key={item.path}
                    item={item}
                    iconsOnly={iconsOnly}
                    onNavigate={onMobileClose}
                  />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {footer && !iconsOnly && (
          <div className="shrink-0 border-t border-sidebar-border p-3">{footer}</div>
        )}

        {footerItems.length > 0 && (
          <ul className="flex flex-col gap-0.5 border-t border-sidebar-border p-3">
            {footerItems.map((item) => (
              <SidebarLink
                key={item.path}
                item={item}
                iconsOnly={iconsOnly}
                onNavigate={onMobileClose}
              />
            ))}
          </ul>
        )}
      </aside>
    </>
  )
}

interface SidebarLinkProps {
  item: NavItem
  iconsOnly: boolean
  onNavigate?: () => void
}

function SidebarLink({ item, iconsOnly, onNavigate }: SidebarLinkProps) {
  // Collapsed sidebar: a parent menu is a plain icon link (its route opens the first entry)
  if (item.children?.length && !iconsOnly) {
    return <SidebarGroup item={item} onNavigate={onNavigate} />
  }
  const Icon = item.icon

  const link = (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          iconsOnly && 'justify-center px-0',
          isActive
            ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-primary'
            : 'hover:bg-sidebar-accent hover:text-sidebar-active-foreground',
        )
      }
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      {iconsOnly ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="flex-1 truncate">{item.label}</span>
      )}
      {item.badge !== undefined &&
        (iconsOnly ? (
          <span className="absolute top-1 right-2 size-1.5 rounded-full bg-critical" />
        ) : (
          <span className="rounded-full bg-critical px-1.5 text-[10px] font-semibold text-on-accent">
            {item.badge}
          </span>
        ))}
    </NavLink>
  )
  // Collapsed sidebar: the label appears beside the icon on hover and focus
  return (
    <li>
      {iconsOnly ? (
        <Tip label={item.label} side="right">
          {link}
        </Tip>
      ) : (
        link
      )}
    </li>
  )
}

/** Menu with a sub-menu: opens automatically on its routes and can be toggled */
function SidebarGroup({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const submenuId = useId()
  const within = pathname === item.path || pathname.startsWith(`${item.path}/`)
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? within
  const Icon = item.icon

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? submenuId : undefined}
        onClick={() => setToggled(!open)}
        className={cn(
          'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-active-foreground',
          within && 'font-semibold text-sidebar-active-foreground',
        )}
      >
        <Icon className="size-[18px] shrink-0" aria-hidden />
        <span className="flex-1 truncate text-left">{item.label}</span>
        <ChevronDown
          className={cn('size-3.5 shrink-0 transition-transform', !open && '-rotate-90')}
          aria-hidden
        />
      </button>
      {open && (
        <ul
          id={submenuId}
          className="mt-1 ml-5 flex flex-col gap-0.5 border-l border-sidebar-border pl-2.5"
        >
          {item.children?.map((child) => (
            <li key={child.path}>
              <NavLink
                to={child.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                    isActive
                      ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground'
                      : 'hover:bg-sidebar-accent hover:text-sidebar-active-foreground',
                  )
                }
              >
                <child.icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{child.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
