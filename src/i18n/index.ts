import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { common as enCommon } from './locales/en/common'
import { grid as enGrid } from './locales/en/grid'
import { common as hiCommon } from './locales/hi/common'
import { grid as hiGrid } from './locales/hi/grid'
import { common as mrCommon } from './locales/mr/common'
import { grid as mrGrid } from './locales/mr/grid'
import { INTL_LOCALE, LANGUAGES, type Language } from './types'

/**
 * i18n for the data grid and Masters module only (the dashboard stays
 * English). Imported only from lazy-loaded chunks so the entry bundle doesn't
 * carry i18next.
 */

const LANGUAGE_KEY = 'language'

function storedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY)
    return LANGUAGES.includes(saved as Language) ? (saved as Language) : 'en'
  } catch {
    return 'en'
  }
}

export const resources = {
  en: { common: enCommon, grid: enGrid },
  hi: { common: hiCommon, grid: hiGrid },
  mr: { common: mrCommon, grid: mrGrid },
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: storedLanguage(),
    fallbackLng: 'en',
    supportedLngs: [...LANGUAGES],
    defaultNS: 'common',
    ns: ['common', 'grid'],
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  })

  i18n.on('languageChanged', (lng) => {
    try {
      localStorage.setItem(LANGUAGE_KEY, lng)
    } catch {
      // storage unavailable (private mode) — the choice just isn't remembered
    }
  })
}

/** Register more namespaces (e.g. the Masters feature's labels) from the chunk that owns them. */
export function addTranslations(ns: string, bundles: Record<Language, object>) {
  for (const lng of LANGUAGES) i18n.addResourceBundle(lng, ns, bundles[lng], true, true)
}

/** Intl locale for the active UI language */
export function intlLocale(language = i18n.language): string {
  return INTL_LOCALE[(LANGUAGES.includes(language as Language) ? language : 'en') as Language]
}

export { i18n }
