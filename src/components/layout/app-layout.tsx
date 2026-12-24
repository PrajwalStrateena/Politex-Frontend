import { useMemo } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Header } from '@/components/layout/header'
import { HeaderActions } from '@/components/layout/header-actions'
import { Sidebar } from '@/components/layout/sidebar'
import { findNavItem, mainNavigation, type NavItem } from '@/config/navigation'
import { env } from '@/lib/env'
import { useT } from '@/lib/i18n'
import { useTerm } from '@/lib/i18n/terms'
import { useUiStore } from '@/store/ui-store'

function LogoMark() {
  return (
    <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-hero-from to-hero-to text-sm font-bold text-accent shadow-card">
      {env.VITE_APP_NAME.charAt(0)}
    </span>
  )
}

const desktopQuery = '(min-width: 1024px)'

/** App shell: sidebar + header + routed page content. */
export function AppLayout() {
  const { pathname } = useLocation()
  const active = findNavItem(pathname)
  const t = useT()
  const tt = useTerm()
  // Menu labels in the user's language: a translation key, else the glossary (Masters sub-menu), else English
  const label = (item: NavItem) => (item.labelKey ? t(item.labelKey) : tt(item.label))
  const sections = useMemo(() => {
    const tr = (item: NavItem): NavItem => ({
      ...item,
      label: item.labelKey ? t(item.labelKey) : tt(item.label),
      children: item.children?.map(tr),
    })
    return mainNavigation.map((s) => ({
      ...s,
      title: s.titleKey ? t(s.titleKey) : s.title,
      items: s.items.map(tr),
    }))
  }, [t, tt])
  // Breadcrumb: a section title or, for sub-menu pages, the parent's label
  const sectionLabels = useMemo(
    () =>
      new Map(
        mainNavigation.flatMap((s, i) => [
          [s.title, sections[i]!.title] as const,
          ...s.items.map((item, j) => [item.label, sections[i]!.items[j]!.label] as const),
        ]),
      ),
    [sections],
  )
  const { sidebarCollapsed, mobileSidebarOpen, toggleSidebarCollapsed, setMobileSidebarOpen } =
    useUiStore()

  // One menu button: collapses the sidebar on desktop, opens the drawer on mobile
  const onMenuClick = () => {
    if (window.matchMedia(desktopQuery).matches) toggleSidebarCollapsed()
    else setMobileSidebarOpen(true)
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        sections={sections}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        brand={
          <span className="flex items-center gap-2.5">
            <LogoMark />
            <span className="flex flex-col leading-none">
              <span className="text-sm font-bold tracking-[0.18em] text-foreground">
                {env.VITE_APP_NAME}
              </span>
              <span className="mt-1 text-[10px] text-sidebar-muted">Campaign intelligence</span>
            </span>
          </span>
        }
        collapsedBrand={<LogoMark />}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={active ? label(active.item) : 'Not found'}
          section={active?.section && (sectionLabels.get(active.section) ?? active.section)}
          onMenuClick={onMenuClick}
          actions={<HeaderActions />}
        />
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
