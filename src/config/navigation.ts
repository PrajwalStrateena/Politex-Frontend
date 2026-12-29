import {
  BellRing,
  Building2,
  CalendarDays,
  HandHeart,
  Database,
  FileScan,
  Flag,
  History,
  Lock,
  Map,
  Languages,
  LayoutDashboard,
  MapPinned,
  MessageSquareText,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Star,
  Tags,
  Users,
  UsersRound,
  Vote,
  Wallet,
  Contact,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { env } from '@/lib/env'
import type { MessageKey } from '@/lib/i18n/en'

export interface NavItem {
  /** English label; `labelKey` gives the translated one */
  label: string
  labelKey?: MessageKey
  path: string
  icon: LucideIcon
  /** Small count shown next to the label, e.g. unread items */
  badge?: number
  description?: string
  /** Sub-menu entries; the item then expands and collapses in the sidebar */
  children?: NavItem[]
}

export interface NavSection {
  title: string
  titleKey?: MessageKey
  items: NavItem[]
}

export const mainNavigation: NavSection[] = [
  {
    title: 'Overview',
    titleKey: 'nav.overview',
    items: [
      { label: 'Dashboard', labelKey: 'nav.dashboard', path: '/', icon: LayoutDashboard },
      // Right under the Dashboard: the AI is used from every part of the office's work
      ...(env.VITE_ENABLE_ASSISTANT
        ? [
            {
              label: 'AI Assistant',
              labelKey: 'nav.assistant' as const,
              path: '/assistant',
              icon: Sparkles,
              description:
                'Issue analysis, narrative drafting and questions, in Marathi, Hindi or English.',
            },
          ]
        : []),
    ],
  },
  {
    title: 'Citizen service',
    titleKey: 'nav.citizen',
    items: [
      {
        label: 'Grievances',
        labelKey: 'nav.grievances',
        path: '/grievances',
        icon: MessageSquareText,
        description: 'Citizen complaints by ward: register, forward, follow up and close.',
      },
      {
        label: 'Alerts',
        labelKey: 'nav.alerts',
        path: '/alerts',
        icon: BellRing,
        description: 'Rising complaint counts, overdue and stale complaints, raised every hour.',
      },
      {
        label: 'Ward map',
        labelKey: 'nav.wardMap',
        path: '/map',
        icon: Map,
        description: 'Wards coloured by open complaints; click one for its summary and complaints.',
      },
      {
        label: 'Work done',
        labelKey: 'nav.workDone',
        path: '/work-done',
        icon: HandHeart,
        description:
          'Help given to people (jobs, schemes, medical help…) with their contact and village.',
      },
      {
        label: 'Events',
        labelKey: 'nav.events',
        path: '/events',
        icon: CalendarDays,
        description:
          'Invitations and functions on a calendar, with reminders before each one starts.',
      },
      {
        label: 'Expenses',
        labelKey: 'nav.expenses',
        path: '/expenses',
        icon: Wallet,
        description:
          'What rallies, events, the office and the election cost, checked against the ECI rules.',
      },
      {
        label: 'Super Data',
        labelKey: 'nav.superData',
        path: '/super-data',
        icon: Star,
        description:
          'Everyone the office has helped or who invited the MLA: complaints, work done, events.',
      },
    ],
  },
  {
    // Campaign data: kept apart from complaints and citizen work (the purpose wall)
    title: 'Campaign',
    titleKey: 'nav.campaign',
    items: [
      {
        label: 'Election history',
        labelKey: 'nav.electionHistory',
        path: '/election-history',
        icon: History,
        description:
          'Assembly and Lok Sabha results for the constituency, from the Election Commission.',
      },
      {
        label: 'Document reader',
        labelKey: 'nav.documents',
        path: '/documents',
        icon: FileScan,
        description:
          'PDFs to checked data: voter roll parts, Form 20 booth results, any table. Scanned Marathi too.',
      },
      {
        label: 'Voter roll',
        labelKey: 'nav.voterRoll',
        path: '/voter-roll',
        icon: Contact,
        description:
          'Electoral roll of the constituency from voters.eci.gov.in, part by part. Campaign data.',
      },
      {
        label: 'Voter map',
        labelKey: 'nav.voterMap',
        path: '/voter-map',
        icon: MapPinned,
        description: 'Villages on the map with their electors from the voter roll. Campaign data.',
      },
      {
        label: 'Families',
        labelKey: 'nav.families',
        path: '/families',
        icon: UsersRound,
        description:
          'Family list from the voter software by village, revenue circle and polling station. Campaign data.',
      },
    ],
  },
  {
    title: 'Administration',
    titleKey: 'nav.administration',
    items: [
      {
        label: 'Masters',
        labelKey: 'nav.masters',
        path: '/masters',
        icon: Database,
        description: 'Geography, complaint categories, departments and other reference data.',
        // One entry per master — keys match src/features/masters/configs
        children: [
          { label: 'Constituency profile', path: '/masters/constituency', icon: Vote },
          { label: 'Geography & booths', path: '/masters/geography', icon: MapPinned },
          { label: 'Complaint categories', path: '/masters/category', icon: Tags },
          { label: 'Priorities', path: '/masters/priority', icon: Flag },
          { label: 'Complaint statuses', path: '/masters/status', icon: Workflow },
          { label: 'Government offices', path: '/masters/department', icon: Building2 },
          { label: 'Users', path: '/masters/user', icon: Users },
          { label: 'Roles', path: '/masters/role', icon: ShieldCheck },
          { label: 'Cadre (karyakarta)', path: '/masters/cadre', icon: UsersRound },
          { label: 'Languages', path: '/masters/language', icon: Languages },
          { label: 'Alert rules', path: '/masters/alertRule', icon: BellRing },
        ],
      },
      {
        label: 'Audit log',
        labelKey: 'nav.audit',
        path: '/audit',
        icon: ScrollText,
        description: 'Every change, export, contact reveal and sign-in, with who and when.',
      },
      {
        label: 'Privacy',
        labelKey: 'nav.privacy',
        path: '/privacy',
        icon: Lock,
        description:
          'Privacy contact, how long citizen details are kept, deleting them on request.',
      },
    ],
  },
]

function findExact(pathname: string): { item: NavItem; section?: string } | undefined {
  for (const section of mainNavigation) {
    for (const item of section.items) {
      if (item.path === pathname) return { item, section: section.title }
      // Sub-menu entries show their parent as the breadcrumb, e.g. "Masters / Departments"
      const child = item.children?.find((c) => c.path === pathname)
      if (child) return { item: child, section: item.label }
    }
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
