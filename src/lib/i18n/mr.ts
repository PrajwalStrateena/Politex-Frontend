/*
 * DRAFT: Marathi wording was machine-drafted and has NOT been reviewed.
 * A native speaker in the office must review it before go-live.
 * Missing keys fall back to English. Digits stay 0-9 (Indian grouping 2,89,934).
 */
import type { Messages } from './en'

export const mr: Messages = {
  'language.label': 'भाषा',

  'nav.overview': 'आढावा',
  'nav.administration': 'प्रशासन',
  'nav.dashboard': 'डॅशबोर्ड',
  'nav.grievances': 'तक्रारी',
  'nav.alerts': 'सूचना',
  'nav.electionHistory': 'निवडणूक इतिहास',
  'nav.assistant': 'एआय सहाय्यक',
  'nav.masters': 'मास्टर्स',

  'common.loading': 'लोड होत आहे…',
  'common.retry': 'पुन्हा प्रयत्न करा',
  'common.couldNotLoad': 'हा भाग लोड झाला नाही.',
  'common.viewAll': 'सर्व पहा',
  'common.showMore': 'आणखी दाखवा',
  'common.showLess': 'कमी दाखवा',
  'common.notAssigned': 'कोणालाही दिलेले नाही',
  'common.votes': 'मते',

  'dashboard.title': 'डॅशबोर्ड',
  'dashboard.subtitle': '{area} मध्ये आत्ता कशावर कार्यवाही करायची आहे.',
  'dashboard.updated': '{time} ला अद्ययावत',
  'dashboard.mla.line': 'विद्यमान आमदार: {name} ({party}), {year} मध्ये {margin} मतांनी विजयी.',
  'dashboard.mla.link': 'निवडणूक इतिहास पहा',

  'elections.title': 'निवडणूक इतिहास',
  'elections.subtitle':
    '{name} ({number}) विधानसभेचे 1957 पासूनचे निकाल, आणि {lokSabha} लोकसभा मतदारसंघ.',
  'elections.result': 'विधानसभा निकाल {year}',
  'elections.mlas': '1957 पासूनचे आमदार',
  'elections.history': '1957 पासूनच्या विधानसभा निवडणुका',
  'elections.lokSabha': '{name} लोकसभा',
  'elections.facts': 'मतदारसंघाची माहिती',
  'elections.source': 'स्रोत',
  'elections.lastUpdated': 'शेवटचे अद्ययावत {date}',
}
