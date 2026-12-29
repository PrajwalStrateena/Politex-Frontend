import { describe, expect, it } from 'vitest'
import { REPORT_PROMPTS } from '@/features/chat/data/report-prompts'
import { STARTERS } from '@/features/chat/data/starters'
import { modulesEn, modulesHi, modulesMr } from '.'

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('labels of the newer screens', () => {
  it.each([
    ['Marathi', modulesMr],
    ['Hindi', modulesHi],
  ] as const)('are all translated into %s, with the same {placeholders}', (_, dictionary) => {
    const missing = Object.keys(modulesEn).filter((k) => !(k in dictionary))
    expect(missing).toEqual([])
    for (const [key, english] of Object.entries(modulesEn)) {
      expect(placeholders((dictionary as Record<string, string>)[key]!), key).toEqual(
        placeholders(english),
      )
    }
  })

  it('offers the same report prompts and starter questions in every language', () => {
    const shape = (groups: (typeof REPORT_PROMPTS)['en']) => groups.map((g) => g.items.length)
    expect(shape(REPORT_PROMPTS.mr)).toEqual(shape(REPORT_PROMPTS.en))
    expect(shape(REPORT_PROMPTS.hi)).toEqual(shape(REPORT_PROMPTS.en))
    for (const language of ['mr', 'hi'] as const)
      for (const mode of ['assistant', 'analysis', 'narrative'] as const)
        expect(STARTERS[language][mode]).toHaveLength(STARTERS.en[mode].length)
  })
})
