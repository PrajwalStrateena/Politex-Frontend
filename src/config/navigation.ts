import {
  CalendarDays,
  ChartColumn,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  Map,
  Megaphone,
  MessagesSquare,
  Newspaper,
  Radio,
  Settings,
  Swords,
  Table2,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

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

// Placeholder menu — every path except "/" renders the "coming soon" page for now
export const mainNavigation: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard },
      {
        label: 'Live Feed',
        path: '/live',
        icon: Radio,
        description: 'Real-time stream of news, social mentions and campaign events.',
      },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      {
        label: 'Polls & Surveys',
        path: '/polls',
        icon: ChartColumn,
        description: 'Poll tracking, cross-tabs and survey results.',
      },
      {
        label: 'Media Monitor',
        path: '/media',
        icon: Newspaper,
        badge: 6,
        description: 'Coverage, sentiment and share of voice across outlets.',
      },
      {
        label: 'Opposition',
        path: '/opposition',
        icon: Swords,
        description: 'Rival statements, ad spend and policy positions.',
      },
      {
        label: 'Voter Issues',
        path: '/issues',
        icon: MessagesSquare,
        description: 'What voters care about, by region and demographic.',
      },
    ],
  },
  {
    title: 'Ground Game',
    items: [
      {
        label: 'Districts',
        path: '/districts',
        icon: Map,
        description: 'District-level results, targets and battleground ratings.',
      },
      {
        label: 'Volunteers',
        path: '/volunteers',
        icon: Users,
        description: 'Volunteer roster, shifts and door-knock progress.',
      },
      {
        label: 'Events',
        path: '/events',
        icon: CalendarDays,
        description: 'Schedule, town halls and public appearances.',
      },
    ],
  },
  {
    title: 'Operations',
    items: [
      {
        label: 'Fundraising',
        path: '/fundraising',
        icon: Wallet,
        description: 'Donations, donors and spend against budget.',
      },
      {
        label: 'Communications',
        path: '/communications',
        icon: Megaphone,
        description: 'Press releases, messaging and outreach campaigns.',
      },
      {
        label: 'Reports',
        path: '/reports',
        icon: FileText,
        description: 'Briefings and exports for the campaign team.',
      },
    ],
  },
]

export const footerNavigation: NavItem[] = [
  {
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    description: 'Account, team and data-source settings.',
  },
  { label: 'Help', path: '/help', icon: LifeBuoy, description: 'Guides and support.' },
]

export const allNavItems: NavItem[] = [
  ...mainNavigation.flatMap((section) => section.items),
  ...footerNavigation,
]

/** Routes with a header title but no sidebar entry (development tools) */
export const hiddenNavItems: NavItem[] = import.meta.env.DEV
  ? [{ label: 'Grid styleguide', path: '/styleguide/grid', icon: Table2 }]
  : []

function findExact(pathname: string) {
  for (const section of mainNavigation) {
    const item = section.items.find((i) => i.path === pathname)
    if (item) return { item, section: section.title }
  }
  const item = [...footerNavigation, ...hiddenNavItems].find((i) => i.path === pathname)
  return item ? { item, section: undefined } : undefined
}

/**
 * Find the menu entry (and its section) for a route path. Sub-routes such as
 * /masters/village resolve to their parent entry (/masters).
 */
export function findNavItem(pathname: string) {
  for (let path = pathname; path; path = path.slice(0, path.lastIndexOf('/'))) {
    const match = findExact(path)
    if (match) return match
  }
  return undefined
}
