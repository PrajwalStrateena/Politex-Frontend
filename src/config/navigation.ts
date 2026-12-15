import { Database, LayoutDashboard, type LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  /** Small count shown next to the label, e.g. unread items */
  badge?: number
  description?: string
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const mainNavigation: NavSection[] = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', path: '/', icon: LayoutDashboard }],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Masters',
        path: '/masters',
        icon: Database,
        description: 'Geography, complaint categories, departments and other reference data.',
      },
    ],
  },
]

function findExact(pathname: string) {
  for (const section of mainNavigation) {
    const item = section.items.find((i) => i.path === pathname)
    if (item) return { item, section: section.title }
  }
  return undefined
}

/**
 * Find the menu entry (and its section) for a route path. Sub-routes such as
 * /masters/department resolve to their parent entry (/masters).
 */
export function findNavItem(pathname: string) {
  for (let path = pathname; path; path = path.slice(0, path.lastIndexOf('/'))) {
    const match = findExact(path)
    if (match) return match
  }
  return undefined
}
