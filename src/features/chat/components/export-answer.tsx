import { renderToStaticMarkup } from 'react-dom/server'
import { mastersService } from '@/api/mastersApi'
import { constituencyLabel } from '@/api/referenceApi'
import { reportsService, type PeopleReport } from '@/api/reportsApi'
import { downloadCsv, toCsv } from '@/lib/csv'
import { DATE_LOCALE, translate, type Language, type MessageKey } from '@/lib/i18n'
import { aboutRecords, answerTables, guessFromQuestion, guessPlace, periodRange } from '../report'
import { MarkdownText } from './markdown-text'

/**
 * Download an answer as PDF or Excel. When the question was about the office's records ("complaints resolved
 * this month in Junegaon"), the file also lists the people behind it with their names and mobile numbers, read
 * from the database for the same list, period and village. That list never goes to the AI; the server writes
 * each export with full numbers to the audit log. To change what is listed, ask the assistant another question.
 */

const stamp = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const fileName = (question: string) =>
  `politex-${(question || 'report')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .slice(0, 40)
    .replace(/-+$/, '')
    .toLowerCase()}-${stamp()}`

/** The people behind the answer, for the list, period and village the question was about; null if it was not
 * about the office's records */
async function peopleFor(
  question: string,
  language: Language,
): Promise<{ report: PeopleReport; period: string } | null> {
  if (!aboutRecords(question)) return null
  const tr = (key: string) => translate(language, key as MessageKey)
  const { kind, period } = guessFromQuestion(question)
  const villages = await mastersService
    .options('geography', { filters: { level: 'village' } })
    .catch(() => [])
  const place = guessPlace(question, villages)
  const report = await reportsService.people({ kind, ...periodRange(period), place })
  // Headings in the user's language; the server sends English. "Complaints resolved – Junegaon" keeps the village
  const village = report.title.split(' – ')[1]
  return {
    report: {
      ...report,
      title: tr(`report.kind.${kind}`) + (village ? ` – ${village}` : ''),
      columns: report.columns.map((c) => ({ ...c, label: tr(`report.col.${c.key}`) })),
    },
    period: tr(`report.period.${period}`),
  }
}

/** A report ready to look at before saving: the rows (Excel) or page images (PDF), and how to save it */
export interface PreparedExport {
  kind: 'pdf' | 'excel'
  fileName: string
  /** Names and mobiles listed, when the question was about the office's records */
  people: number
  /** Excel: the sheet's rows */
  rows?: unknown[][]
  /** PDF: one image per page */
  pages?: string[]
  save: () => void
}

export async function prepareExcel(
  answer: string,
  question: string,
  language: Language = 'en',
): Promise<PreparedExport> {
  const people = await peopleFor(question, language)
  const rows: unknown[][] = [
    [question || translate(language, 'report.title')],
    [
      translate(language, 'report.office', { place: constituencyLabel(language === 'mr') }),
      stamp(),
    ],
  ]
  const tables = answerTables(answer)
  if (tables.length) rows.push([], ...tables)
  if (people) {
    const { report, period } = people
    rows.push(
      [],
      [
        `${report.title} · ${period} · ${translate(language, 'report.people', { count: report.rows.length })}`,
      ],
      report.columns.map((c) => c.label),
      ...report.rows.map((r) => report.columns.map((c) => r[c.key] ?? '')),
    )
  }
  if (!tables.length && !people) rows.push([], [answer])
  const name = fileName(question)
  return {
    kind: 'excel',
    fileName: `${name}.csv`,
    people: people?.report.rows.length ?? 0,
    rows,
    save: () => downloadCsv(name, toCsv(rows)),
  }
}

/** Builds and saves straight away (kept for scripts and tests) */
export async function downloadExcel(
  answer: string,
  question: string,
  language: Language = 'en',
): Promise<number> {
  const prepared = await prepareExcel(answer, question, language)
  prepared.save()
  return prepared.people
}

// A4 at 96 dpi, in CSS pixels; the report is laid out at this width and cut into pages between lines
const PAGE_W = 794
const PAGE_H = 1123
const MARGIN = 44

const PDF_CSS = `
  .pdf-report { width: ${PAGE_W}px; box-sizing: border-box; padding: 0 ${MARGIN}px; background: #fff;
    color: #18181b; font: 14px/1.6 'Inter Variable', 'Noto Sans Devanagari Variable', 'Nirmala UI', sans-serif; }
  .pdf-report * { color: inherit; }
  .pdf-report header { border-bottom: 2px solid #18181b; padding: ${MARGIN}px 0 10px; margin-bottom: 18px; }
  .pdf-report header h1 { font-size: 18px; font-weight: 700; margin: 0; }
  .pdf-report header p { margin: 2px 0 0; color: #52525b; font-size: 12px; }
  .pdf-report h2 { font-size: 15px; font-weight: 700; margin: 26px 0 8px; }
  .pdf-report h3, .pdf-report h4, .pdf-report h5, .pdf-report h6 { font-weight: 700; margin: 16px 0 6px; }
  .pdf-report p { margin: 6px 0; }
  .pdf-report ul, .pdf-report ol { padding-left: 22px; margin: 6px 0; }
  .pdf-report table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 12px; }
  .pdf-report th, .pdf-report td { border: 1px solid #d4d4d8; padding: 5px 7px; text-align: left;
    vertical-align: top; }
  .pdf-report th { background: #f4f4f5; font-weight: 600; }
  .pdf-report mark { background: #fef3c7; padding: 0 4px; border-radius: 3px; display: inline; }
  .pdf-report svg { width: 11px; height: 11px; vertical-align: -1px; margin-right: 3px; display: inline; }
  .pdf-report ul { list-style: disc; } .pdf-report ol { list-style: decimal; }
  .pdf-report li { display: list-item; padding-left: 2px; }
  .pdf-report footer { margin-top: 26px; color: #71717a; font-size: 11px; border-top: 1px solid #e4e4e7;
    padding: 8px 0 ${MARGIN}px; }
`

function reportHtml(
  answer: string,
  question: string,
  people: Awaited<ReturnType<typeof peopleFor>>,
  language: Language,
) {
  const title = escapeHtml(question || translate(language, 'report.title'))
  const list = people
    ? `<h2>${escapeHtml(people.report.title)} · ${escapeHtml(people.period)} (${people.report.rows.length})</h2>
       <table><thead><tr>${people.report.columns.map((c) => `<th>${escapeHtml(c.label)}</th>`).join('')}</tr></thead>
       <tbody>${people.report.rows
         .map(
           (r) =>
             `<tr>${people.report.columns.map((c) => `<td>${escapeHtml(r[c.key] ?? '')}</td>`).join('')}</tr>`,
         )
         .join('')}</tbody></table>`
    : ''
  const when = new Date().toLocaleString(DATE_LOCALE[language], {
    dateStyle: 'long',
    timeStyle: 'short',
  })
  return `<style>${PDF_CSS}</style>
<header><h1>${title}</h1><p>${escapeHtml(translate(language, 'report.office', { place: constituencyLabel(language === 'mr') }))} · ${when}</p></header>
${renderToStaticMarkup(<MarkdownText text={answer} />)}
${list}
<footer>${escapeHtml(translate(language, 'report.footer'))}</footer>`
}

/** Where pages may end (in px from the top): under a line of text or a table row, never through one */
export function pageBreaks(bottoms: number[], total: number, pageHeight: number): number[] {
  const stops = [...new Set(bottoms.filter((b) => b > 0 && b < total))].sort((a, b) => a - b)
  const ends: number[] = []
  let start = 0
  while (total - start > pageHeight) {
    const fits = stops.filter((b) => b > start && b <= start + pageHeight)
    // Nothing ends within a page (a very tall block): cut at the page height
    const end = fits.length ? fits[fits.length - 1]! : start + pageHeight
    ends.push(end)
    start = end
  }
  ends.push(total)
  return ends
}

type People = Awaited<ReturnType<typeof peopleFor>>

/** The report as A4 pages. The page is drawn by the browser itself, so Marathi and Hindi letters join correctly */
export async function buildPdf(
  answer: string,
  question: string,
  people: People,
  language: Language = 'en',
) {
  // Loaded on first use only: the libraries are large and most visits never export
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas-pro'),
  ])
  const box = document.createElement('div')
  box.className = 'pdf-report'
  box.style.cssText = 'position:fixed;left:-10000px;top:0;'
  box.innerHTML = reportHtml(answer, question, people, language)
  document.body.append(box)
  try {
    await document.fonts.ready
    const top = box.getBoundingClientRect().top
    const bottoms = [
      ...box.querySelectorAll('header,p,h1,h2,h3,h4,h5,h6,li,tr,hr,blockquote,pre,table,footer'),
    ].map((el) => Math.ceil(el.getBoundingClientRect().bottom - top))
    const total = Math.ceil(box.scrollHeight)
    const scale = 2
    const canvas = await html2canvas(box, { scale, backgroundColor: '#ffffff', logging: false })

    const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
    const pt = pdf.internal.pageSize.getWidth() / PAGE_W
    // A margin above (after the first page, whose header has its own) and below every page
    const ends = pageBreaks(bottoms, total, PAGE_H - 2 * MARGIN)
    const images: string[] = []
    let start = 0
    ends.forEach((end, i) => {
      const slice = document.createElement('canvas')
      slice.width = canvas.width
      slice.height = Math.ceil((end - start) * scale)
      slice
        .getContext('2d')!
        .drawImage(
          canvas,
          0,
          start * scale,
          canvas.width,
          slice.height,
          0,
          0,
          canvas.width,
          slice.height,
        )
      const image = slice.toDataURL('image/jpeg', 0.92)
      images.push(image)
      if (i > 0) pdf.addPage()
      pdf.addImage(image, 'JPEG', 0, i === 0 ? 0 : MARGIN * pt, PAGE_W * pt, (end - start) * pt)
      pdf.setFontSize(8)
      pdf.setTextColor(140)
      pdf.text(
        `${i + 1} / ${ends.length}`,
        pdf.internal.pageSize.getWidth() / 2,
        pdf.internal.pageSize.getHeight() - 16,
        { align: 'center' },
      )
      start = end
    })
    return { pdf, images }
  } finally {
    box.remove()
  }
}

export async function preparePdf(
  answer: string,
  question: string,
  language: Language = 'en',
): Promise<PreparedExport> {
  const people = await peopleFor(question, language)
  const { pdf, images } = await buildPdf(answer, question, people, language)
  const name = `${fileName(question)}.pdf`
  return {
    kind: 'pdf',
    fileName: name,
    people: people?.report.rows.length ?? 0,
    pages: images,
    save: () => pdf.save(name),
  }
}
