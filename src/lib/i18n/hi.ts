/*
 * DRAFT: Hindi wording was machine-drafted and has NOT been reviewed.
 * A native speaker in the office must review it before go-live.
 * Missing keys fall back to English. Digits stay 0-9 (Indian grouping 2,89,934).
 */
import type { Messages } from './en'

export const hi: Messages = {
  'language.label': 'भाषा',

  'nav.overview': 'सारांश',
  'nav.administration': 'प्रशासन',
  'nav.dashboard': 'डैशबोर्ड',
  'nav.grievances': 'शिकायतें',
  'nav.alerts': 'अलर्ट',
  'nav.electionHistory': 'चुनाव इतिहास',
  'nav.assistant': 'एआई सहायक',
  'nav.masters': 'मास्टर्स',

  'common.loading': 'लोड हो रहा है…',
  'common.retry': 'फिर से कोशिश करें',
  'common.couldNotLoad': 'यह हिस्सा लोड नहीं हो सका।',
  'common.viewAll': 'सभी देखें',
  'common.showMore': 'और दिखाएँ',
  'common.showLess': 'कम दिखाएँ',
  'common.notAssigned': 'सौंपा नहीं गया',
  'common.votes': 'वोट',

  'dashboard.title': 'डैशबोर्ड',
  'dashboard.subtitle': '{area} में अभी किस पर कार्रवाई ज़रूरी है।',
  'dashboard.updated': '{time} पर अपडेट',
  'dashboard.mla.line': 'वर्तमान विधायक: {name} ({party}), {year} में {margin} वोटों से जीते।',
  'dashboard.mla.link': 'चुनाव इतिहास देखें',

  'elections.title': 'चुनाव इतिहास',
  'elections.subtitle': '{name} ({number}) विधानसभा के 1957 से नतीजे, और {lokSabha} लोकसभा सीट।',
  'elections.result': 'विधानसभा परिणाम {year}',
  'elections.mlas': '1957 से विधायक',
  'elections.history': '1957 से विधानसभा चुनाव',
  'elections.lokSabha': '{name} लोकसभा',
  'elections.facts': 'निर्वाचन क्षेत्र के तथ्य',
  'elections.source': 'स्रोत',
  'elections.lastUpdated': 'अंतिम अपडेट {date}',
}
