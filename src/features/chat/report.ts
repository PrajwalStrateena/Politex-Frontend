import type { PeopleKind } from '@/api/reportsApi'

export type PeriodKey =
  'today' | 'week' | 'lastWeek' | 'month' | 'lastMonth' | 'year' | 'fy' | 'days30' | 'all'

const iso = (d: Date) => d.toISOString().slice(0, 10)

/** India's date today, as a UTC-midnight Date so date arithmetic does not shift by time zone */
function indiaToday(now = new Date()): Date {
  const d = new Date(now.getTime() + 330 * 60_000)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

/** The first and last day (YYYY-MM-DD) of a period, as the office's figures count them */
export function periodRange(key: PeriodKey, now = new Date()): { from?: string; to?: string } {
  const today = indiaToday(now)
  const y = today.getUTCFullYear()
  const m = today.getUTCMonth()
  const day = (offset: number) => new Date(today.getTime() + offset * 86_400_000)
  const monday = day(-((today.getUTCDay() + 6) % 7))
  switch (key) {
    case 'today':
      return { from: iso(today), to: iso(today) }
    case 'week':
      return { from: iso(monday), to: iso(today) }
    case 'lastWeek':
      return {
        from: iso(new Date(monday.getTime() - 7 * 86_400_000)),
        to: iso(new Date(monday.getTime() - 86_400_000)),
      }
    case 'month':
      return { from: iso(new Date(Date.UTC(y, m, 1))), to: iso(today) }
    case 'lastMonth':
      return { from: iso(new Date(Date.UTC(y, m - 1, 1))), to: iso(new Date(Date.UTC(y, m, 0))) }
    case 'days30':
      return { from: iso(day(-29)), to: iso(today) }
    case 'year':
      return { from: iso(new Date(Date.UTC(y, 0, 1))), to: iso(today) }
    case 'fy':
      return { from: iso(new Date(Date.UTC(m >= 3 ? y : y - 1, 3, 1))), to: iso(today) }
    default:
      return {}
  }
}

/** What list and period the question was about, e.g. "complaints resolved this month" (English or Marathi) */
export function guessFromQuestion(question: string): { kind: PeopleKind; period: PeriodKey } {
  const q = question.toLowerCase()
  const kind: PeopleKind = /overdue|मुदत|समय-सीमा/.test(q)
    ? 'overdue'
    : /pending|open|प्रलंबित|बाकी|लंबित/.test(q)
      ? 'open'
      : /work done|helped|scheme|beneficiar|योजना|मदत|लाभार्थी|मदद/.test(q)
        ? 'work'
        : /super data/.test(q)
          ? 'superdata'
          : /resolv|solved|closed|सोडव|निकाली|पूर्ण|हल/.test(q)
            ? 'resolved'
            : /receiv|registered|came in|आल्या|नोंद|प्राप्त/.test(q)
              ? 'received'
              : 'resolved'
  const period: PeriodKey = /last week|previous week|मागील आठवड|गेल्या आठवड|पिछले सप्ताह|पिछले हफ़्ते/.test(
    q,
  )
    ? 'lastWeek'
    : /this week|या आठवड|इस सप्ताह|इस हफ़्ते/.test(q)
      ? 'week'
      : /last month|previous month|मागील महिन|गेल्या महिन|पिछले महीने/.test(q)
        ? 'lastMonth'
        : /this month|या महिन|चालू महिन|इस महीने/.test(q)
          ? 'month'
          : /today|आज/.test(q)
            ? 'today'
            : /financial year|आर्थिक वर्ष|वित्तीय वर्ष/.test(q)
              ? 'fy'
              : /this year|या वर्ष|चालू वर्ष|इस वर्ष|इस साल/.test(q)
                ? 'year'
                : /30 days|३० दिवस|30 दिन/.test(q)
                  ? 'days30'
                  : 'all'
  return { kind, period }
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim().replace(/\*\*/g, ''))

/** The Markdown tables of an answer as rows (header first), tables separated by an empty row */
export function answerTables(markdown: string): string[][] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[][] = []
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i]!.trim().startsWith('|') || !/^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) continue
    if (out.length) out.push([])
    out.push(cells(lines[i]!))
    for (i += 2; i < lines.length && lines[i]!.trim().startsWith('|'); i++)
      out.push(cells(lines[i]!))
  }
  return out
}

/** Whether the question was about the office's own records, so an export should list the people behind it */
export const aboutRecords = (question: string) =>
  /complaint|grievance|resolv|pending|overdue|helped|beneficiar|work done|scheme|super data|report|names?\b|mobile|तक्रार|सोडव|प्रलंबित|लाभार्थी|योजना|मदत|अहवाल|यादी|नाव|शिकायत|रिपोर्ट|सूची/i.test(
    question,
  )

/** The village named in the question, if any: the longest match wins, so "Paregaon Kh." beats "Paregaon" */
export function guessPlace(question: string, places: { value: string; label: string }[]) {
  const q = question.toLowerCase()
  let best: { value: string; length: number } | undefined
  for (const p of places) {
    const name = p.label
      .toLowerCase()
      .replace(/\s*\(.*\)$/, '')
      .trim()
    if (name.length >= 4 && q.includes(name) && name.length > (best?.length ?? 0))
      best = { value: p.value, length: name.length }
  }
  return best?.value
}
