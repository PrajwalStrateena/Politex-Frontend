import { describe, expect, it } from 'vitest'
import { env } from '@/lib/env'
import { findNavItem, mainNavigation } from './navigation'

const paths = mainNavigation.flatMap((s) => s.items.map((i) => i.path))

describe('navigation', () => {
  it('lists Election history and keeps the Masters "Constituency profile" entry', () => {
    expect(findNavItem('/election-history')?.item.label).toBe('Election history')
    expect(findNavItem('/masters/constituency')?.item.label).toBe('Constituency profile')
  })

  it('shows the AI Assistant only when VITE_ENABLE_ASSISTANT is true', () => {
    expect(paths.includes('/assistant')).toBe(env.VITE_ENABLE_ASSISTANT)
  })

  it('gives every top-level entry a translation key', () => {
    for (const section of mainNavigation) {
      expect(section.titleKey).toBeDefined()
      for (const item of section.items) expect(item.labelKey).toBeDefined()
    }
  })
})
