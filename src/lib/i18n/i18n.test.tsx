import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { authKeys } from '@/api/authApi'
import { makeUser } from '@/test/render'
import { en } from './en'
import { hi } from './hi'
import { mr } from './mr'
import { translate, useLanguage, useT } from './index'

const wrapperFor = (code: string) => {
  const client = new QueryClient()
  client.setQueryData(authKeys.me, makeUser({ code }))
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

describe('translate', () => {
  it('fills placeholders and falls back to English', () => {
    expect(translate('mr', 'dashboard.updated', { time: '10:42' })).toBe('10:42 ला अद्ययावत')
    expect(translate('hi', 'language.en')).toBe('English')
  })

  it('has no Hindi or Marathi key that English lacks', () => {
    for (const dict of [hi, mr]) {
      for (const key of Object.keys(dict)) expect(en).toHaveProperty(key)
    }
  })
})

describe('useLanguage', () => {
  it('remembers the language per user', () => {
    const asA = renderHook(() => ({ ...useLanguage(), t: useT() }), { wrapper: wrapperFor('A') })
    act(() => asA.result.current.setLanguage('mr'))
    expect(asA.result.current.t('nav.grievances')).toBe('तक्रारी')

    const asB = renderHook(() => useLanguage(), { wrapper: wrapperFor('B') })
    expect(asB.result.current.language).toBe('en')
  })
})
