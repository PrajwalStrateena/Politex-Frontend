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
