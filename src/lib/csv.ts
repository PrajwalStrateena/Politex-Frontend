import type { z } from 'zod'

/**
 * CSV helpers: RFC 4180 parsing, row validation against a zod schema, and
 * export. Pure functions — usable on the main thread or inside a Web Worker.
 */

export interface CsvRecord {
  /** 1-based line number in the file where this record starts (header = line 1) */
  line: number
  cells: string[]
}

export interface CsvRowError {
  line: number
  reason: string
}

export interface CsvValidation<T> {
  valid: { line: number; data: T }[]
  errors: CsvRowError[]
  /** Mapped headers the file doesn't contain */
  missingHeaders: string[]
}

const BOM = '﻿'

/**
 * Parse CSV text into records. Handles quoted fields, escaped quotes (""),
 * commas and newlines inside quotes, CRLF/LF/CR line endings and a UTF-8 BOM.
 * Blank lines are skipped.
 */
export function parseCsv(text: string): CsvRecord[] {
  const input = text.startsWith(BOM) ? text.slice(1) : text
  const records: CsvRecord[] = []
  let cells: string[] = []
  let field = ''
  let inQuotes = false
  let line = 1
  let recordLine = 1

  const endRecord = () => {
    cells.push(field)
    if (!(cells.length === 1 && cells[0] === '')) records.push({ line: recordLine, cells })
    cells = []
    field = ''
  }

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        if (ch === '\n' || (ch === '\r' && input[i + 1] !== '\n')) line++
        field += ch
      }
      continue
    }
    if (ch === '"' && field === '') {
      inQuotes = true
    } else if (ch === ',') {
      cells.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      endRecord()
      line++
      recordLine = line
    } else {
      field += ch
    }
  }
  if (field !== '' || cells.length > 0) endRecord()
  return records
}

/** Count data rows cheaply (newlines), to decide main thread vs Web Worker. */
export function estimateRowCount(text: string) {
  let count = 0
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) count++
  return Math.max(0, count - 1)
}

/**
 * Map CSV columns to fields and validate each row with `schema`.
 * `mapping` is { 'CSV header': 'field' } (dotted paths like 'name.mr' allowed). Empty cells are left out so
 * optional fields work; type coercion is the schema's job (z.coerce…).
 */
export function validateCsvRows<S extends z.ZodType>(
  records: CsvRecord[],
  mapping: Record<string, string>,
  schema: S,
): CsvValidation<z.output<S>> {
  const [header, ...rows] = records
  const headerCells = (header?.cells ?? []).map((h) => h.trim())
  const index = new Map(headerCells.map((h, i) => [h.toLowerCase(), i]))
  const missingHeaders = Object.keys(mapping).filter((h) => !index.has(h.toLowerCase()))

  const valid: CsvValidation<z.output<S>>['valid'] = []
  const errors: CsvRowError[] = []

  for (const row of rows) {
    const input: Record<string, unknown> = {}
    for (const [csvHeader, field] of Object.entries(mapping)) {
      const i = index.get(csvHeader.toLowerCase())
      const raw = i === undefined ? undefined : row.cells[i]?.trim()
      if (raw !== undefined && raw !== '') setPath(input, field, raw)
    }
    const result = schema.safeParse(input)
    if (result.success) {
      valid.push({ line: row.line, data: result.data })
    } else {
      const reason = result.error.issues
        .map((issue) =>
          issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
        )
        .join('; ')
      errors.push({ line: row.line, reason })
    }
  }

  return { valid, errors, missingHeaders }
}

/** Set a possibly nested value: setPath(obj, 'name.mr', 'पुणे') */
function setPath(target: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.')
  let node = target
  for (const key of keys.slice(0, -1)) {
    if (typeof node[key] !== 'object' || node[key] === null) node[key] = {}
    node = node[key] as Record<string, unknown>
  }
  node[keys[keys.length - 1]!] = value
}

/** Cells starting with these can be executed as formulas by spreadsheet apps. */
const FORMULA_PREFIX = /^[=+\-@\t\r]/

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  let text = Array.isArray(value) ? value.join('; ') : String(value)
  if (typeof value === 'string' && FORMULA_PREFIX.test(text)) text = `'${text}`
  return /[",\r\n]|^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Serialise rows (first row = header) to CSV text with CRLF line endings. */
export function toCsv(rows: unknown[][]): string {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')
}

/** Trigger a browser download. Adds a UTF-8 BOM so Excel shows Devanagari correctly. */
export function downloadCsv(fileName: string, csv: string) {
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
