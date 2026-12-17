/**
 * English labels: the source of truth and the fallback for Hindi and Marathi.
 * Keys are grouped by screen. `{name}` placeholders are filled in by `t()`.
 */
export const en = {
  // Language switcher
  'language.label': 'Language',
  'language.en': 'English',
  'language.hi': 'हिन्दी (Hindi)',
  'language.mr': 'मराठी (Marathi)',

  // Navigation
  'nav.overview': 'Overview',
  'nav.administration': 'Administration',
  'nav.dashboard': 'Dashboard',
  'nav.grievances': 'Grievances',
  'nav.alerts': 'Alerts',
  'nav.electionHistory': 'Election history',
  'nav.assistant': 'AI Assistant',
  'nav.masters': 'Masters',

  // Shared states
  'common.loading': 'Loading…',
  'common.retry': 'Retry',
  'common.couldNotLoad': 'Could not load this block.',
  'common.viewAll': 'View all',
  'common.showMore': 'Show more',
  'common.showLess': 'Show less',
  'common.notAssigned': 'Not assigned',
  'common.votes': 'votes',

  // Dashboard
  'dashboard.title': 'Dashboard',
  'dashboard.subtitle': 'What needs action now, across {area}.',
  'dashboard.updated': 'Updated {time}',
  'dashboard.mla.line': 'Sitting MLA: {name} ({party}), won {year} by {margin} votes.',
  'dashboard.mla.link': 'View election history',

  'dashboard.currentState': 'Current state. The date filter does not change these numbers.',
  'dashboard.emptyTitle': 'No complaints yet',
  'dashboard.emptyText':
    'Register walk-ins, calls and WhatsApp complaints, or import the office register. These blocks fill in as complaints arrive.',
  'dashboard.emptyAdd': 'Add first complaint',
  'dashboard.emptyImport': 'Import register',
  'dashboard.emptyNoRights': 'Complaints registered by the office will appear here.',

  // KPI strip
  'kpi.label': 'Complaint numbers',
  'kpi.open': 'Open',
  'kpi.openHint': 'Waiting on an office',
  'kpi.overdue': 'Overdue',
  'kpi.overdueHint': 'Open past the due date',
  'kpi.newToday': 'New today',
  'kpi.newTodayHint': 'Received since midnight',
  'kpi.resolvedWeek': 'Resolved this week',
  'kpi.resolvedWeekHint': 'Since Monday',
  'kpi.unseenAlerts': 'Unseen alerts',
  'kpi.unseenAlertsHint': 'Not yet looked at',

  // Needs action today
  'needs.title': 'Needs action today',
  'needs.helper': 'Overdue, due within 24 hours, or Critical / High priority. Overdue first.',
  'needs.ticket': 'Ticket',
  'needs.place': 'Place',
  'needs.category': 'Category',
  'needs.priority': 'Priority',
  'needs.due': 'Due',
  'needs.assigned': 'Assigned to',
  'needs.viewAll': 'View all open complaints',
  'needs.more': 'Showing {shown} of {total}',
  'needs.empty': 'Nothing needs action today.',
  'due.overdue': 'Overdue {time}',
  'due.in': 'in {time}',
  'due.none': 'No due date',
  'priority.CRITICAL': 'Critical',
  'priority.HIGH': 'High',
  'priority.MEDIUM': 'Medium',
  'priority.LOW': 'Low',

  // Alerts
  'alerts.title': 'Alerts',
  'alerts.unseenCount': '{count} unseen',
  'alerts.markSeen': 'Mark seen',
  'alerts.seenBy': 'Seen by {name}, {time}',
  'alerts.resolved': 'Resolved {time}',
  'alerts.seeComplaints': 'See complaints',
  'alerts.seeComplaint': 'Open {ticket}',
  'alerts.viewAll': 'View all alerts',
  'alerts.empty': 'No unseen alerts.',
  'alerts.raised': 'Raised {time}',
  'time.justNow': 'just now',
  'severity.critical': 'Critical',
  'severity.warning': 'Warning',
  'severity.info': 'Info',
  'alertsPage.title': 'Alerts',
  'alertsPage.subtitle':
    'Raised every hour: rising complaint counts, complaints past their due date, and complaints with no update for 7 days.',
  'alertsPage.rule': 'Rule',
  'alertsPage.allRules': 'All rules',
  'alertsPage.from': 'Raised from',
  'alertsPage.to': 'Raised to',
  'alertsPage.status.unseen': 'Unseen',
  'alertsPage.status.seen': 'Seen',
  'alertsPage.status.resolved': 'Resolved',
  'alertsPage.status.all': 'All',
  'alertsPage.count': '{count} alerts',
  'alertsPage.empty': 'No alerts match these filters.',
  'alertsPage.previous': 'Previous',
  'alertsPage.next': 'Next',
  'alertsPage.page': 'Page {page} of {pages}',

  // Election history page
  'elections.title': 'Election history',
  'elections.subtitle':
    '{name} ({number}) assembly results since 1957, and the {lokSabha} Lok Sabha seat.',
  'elections.result': 'Assembly result {year}',
  'elections.mlas': 'MLAs since 1957',
  'elections.history': 'Assembly elections since 1957',
  'elections.lokSabha': '{name} Lok Sabha',
  'elections.facts': 'Constituency facts',
  'elections.source': 'Source',
  'elections.lastUpdated': 'last updated {date}',
} as const

export type MessageKey = keyof typeof en
export type Messages = Partial<Record<MessageKey, string>>
