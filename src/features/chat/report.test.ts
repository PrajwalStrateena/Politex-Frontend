import { describe, expect, it } from 'vitest'
import { aboutRecords, answerTables, guessFromQuestion, guessPlace, periodRange } from './report'

describe('guessFromQuestion', () => {
  it('reads the list and the period from English or Marathi questions', () => {
    expect(guessFromQuestion('Give me a report of complaints I resolved this month')).toEqual({
      kind: 'resolved',
      period: 'month',
    })
    expect(guessFromQuestion('या महिन्यात किती तक्रारी सोडवल्या? गावनिहाय सांगा')).toEqual({
      kind: 'resolved',
      period: 'month',
    })
    expect(guessFromQuestion('Which complaints are pending since last week?')).toMatchObject({
      kind: 'open',
      period: 'lastWeek',
    })
    expect(guessFromQuestion('योजनेचा लाभ मिळालेले लाभार्थी या वर्षी')).toEqual({
      kind: 'work',
      period: 'year',
    })
  })
})

describe('periodRange', () => {
  // 28 Dec 2026, 15:00 in India (a Monday)
  const now = new Date('2026-12-28T09:30:00Z')
  it('counts periods in India dates', () => {
    expect(periodRange('month', now)).toEqual({ from: '2026-12-01', to: '2026-12-28' })
    expect(periodRange('lastMonth', now)).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(periodRange('week', now)).toEqual({ from: '2026-12-28', to: '2026-12-28' })
    expect(periodRange('lastWeek', now)).toEqual({ from: '2026-12-21', to: '2026-12-27' })
    expect(periodRange('fy', now)).toEqual({ from: '2026-04-01', to: '2026-12-28' })
    expect(periodRange('all', now)).toEqual({})
  })
  it('uses the India date just after midnight', () => {
    // 00:30 on 1 Jan 2027 in India is still 31 Dec in UTC
    expect(periodRange('today', new Date('2026-12-31T19:00:00Z'))).toEqual({
      from: '2027-01-01',
      to: '2027-01-01',
    })
  })
})

describe('answerTables', () => {
  it('turns the tables of an answer into rows for Excel', () => {
    const text =
      'Report\n\n| Village | Resolved |\n|---|---|\n| **Junegaon** | 3 |\n| Tigaon | 2 |\n\nDone'
    expect(answerTables(text)).toEqual([
      ['Village', 'Resolved'],
      ['Junegaon', '3'],
      ['Tigaon', '2'],
    ])
  })
})

describe('aboutRecords and guessPlace', () => {
  it('lists people only for questions about the office records, in the village asked about', () => {
    expect(aboutRecords('Complaints resolved this month in Paregaon Kh.')).toBe(true)
    expect(aboutRecords('या महिन्यात किती तक्रारी सोडवल्या?')).toBe(true)
    expect(aboutRecords('How do I add a name to a ration card?')).toBe(true)
    expect(aboutRecords('Draft a speech for the Janata Darbar')).toBe(false)
    const places = [
      { value: 'VIL-P', label: 'Paregaon' },
      { value: 'VIL-PK', label: 'Paregaon Kh.' },
    ]
    expect(guessPlace('Complaints resolved in Paregaon Kh. this month', places)).toBe('VIL-PK')
    expect(guessPlace('Complaints resolved this month', places)).toBeUndefined()
  })
})
