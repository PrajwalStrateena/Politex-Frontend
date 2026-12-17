import { useCallback } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useMe } from '@/api/authApi'
import { en, type MessageKey, type Messages } from './en'
import { hi } from './hi'
import { mr } from './mr'

export type Language = 'en' | 'hi' | 'mr'
export type { MessageKey }

export const LANGUAGES: Language[] = ['en', 'hi', 'mr']

/** Locale for dates and times: Indian formats, month names in the language, digits always 0-9 */
export const DATE_LOCALE: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN-u-nu-latn',
  mr: 'mr-IN-u-nu-latn',
}
const dictionaries: Record<Language, Messages> = { en, hi, mr }

/** Fills `{name}` placeholders; missing Hindi/Marathi keys fall back to English. */
export function translate(
  language: Language,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  // Unknown keys (e.g. a new priority code) show the key rather than breaking the page
  const text: string = dictionaries[language][key] ?? en[key] ?? key
  return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => String(vars[name] ?? m)) : text
}

interface LanguageState {
  /** Each signed-in user's choice, by user code, so a shared office PC keeps each person's language */
  byUser: Record<string, Language>
  set: (user: string, language: Language) => void
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      byUser: {},
      set: (user, language) => set((s) => ({ byUser: { ...s.byUser, [user]: language } })),
    }),
    { name: 'politex.language', storage: createJSONStorage(() => localStorage) },
  ),
)

/** The signed-in user's language (English before sign-in) and a setter. */
export function useLanguage() {
  const user = useMe().data?.code
  const language = useLanguageStore((s) => (user ? s.byUser[user] : undefined)) ?? 'en'
  const setFor = useLanguageStore((s) => s.set)
  const setLanguage = useCallback((l: Language) => user && setFor(user, l), [user, setFor])
  return { language, setLanguage }
}

/** `t('dashboard.title')`, `t('dashboard.updated', { time })` in the user's language. */
export function useT() {
  const { language } = useLanguage()
  return useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  )
}
