import { z } from 'zod'
import { estimateRowCount, parseCsv, toCsv, validateCsvRows } from './csv'

describe('parseCsv', () => {
  it('parses quoted fields, escaped quotes and embedded newlines', () => {
    const records = parseCsv(
      'code,name\r\nA1,"Pune, city"\r\nA2,"He said ""hi"""\nA3,"two\nlines"\n',
    )
    expect(records.map((r) => r.cells)).toEqual([
      ['code', 'name'],
      ['A1', 'Pune, city'],
      ['A2', 'He said "hi"'],
      ['A3', 'two\nlines'],
    ])
  })

  it('reports the line each record starts on and skips blank lines', () => {
    const records = parseCsv('h\n\nx\n"a\nb"\ny')
    expect(records.map((r) => r.line)).toEqual([1, 3, 4, 6])
  })

  it('strips a UTF-8 BOM and keeps Devanagari text intact', () => {
    const [header, row] = parseCsv('﻿name_mr\nपाणीपुरवठा विभाग')
    expect(header?.cells).toEqual(['name_mr'])
    expect(row?.cells).toEqual(['पाणीपुरवठा विभाग'])
  })
})

describe('validateCsvRows', () => {
  const schema = z.object({
    code: z.string().regex(/^[A-Z0-9-]+$/, 'Use capitals, digits and dashes'),
    name: z.string().min(2),
    slaHours: z.coerce.number().int().positive().optional(),
  })
  const mapping = { Code: 'code', Name: 'name', 'SLA hours': 'slaHours' }

  it('returns valid rows and one error per bad row with its line number', () => {
    const records = parseCsv('Code,Name,SLA hours\nWAT-1,Water,48\nbad code,Roads,24\nELE-1,E,x\n')
    const { valid, errors, missingHeaders } = validateCsvRows(records, mapping, schema)

    expect(missingHeaders).toEqual([])
    expect(valid).toEqual([{ line: 2, data: { code: 'WAT-1', name: 'Water', slaHours: 48 } }])
    expect(errors).toHaveLength(2)
    expect(errors[0]).toEqual({ line: 3, reason: 'code: Use capitals, digits and dashes' })
    expect(errors[1]?.line).toBe(4)
    expect(errors[1]?.reason).toMatch(/name:/)
    expect(errors[1]?.reason).toMatch(/slaHours:/)
  })

  it('matches headers case-insensitively and reports missing ones', () => {
    const records = parseCsv('code,NAME\nA,Alpha')
    const { valid, missingHeaders } = validateCsvRows(records, mapping, schema)
    expect(missingHeaders).toEqual(['SLA hours'])
    expect(valid[0]?.data).toEqual({ code: 'A', name: 'Alpha' })
  })
})

describe('toCsv', () => {
  it('quotes when needed and neutralises spreadsheet formulas', () => {
    expect(
      toCsv([
        ['a', 'b'],
        ['x,y', '=SUM(A1)'],
        ['say "hi"', 5],
        [['p', 'q'], null],
      ]),
    ).toBe('a,b\r\n"x,y",\'=SUM(A1)\r\n"say ""hi""",5\r\np; q,')
  })

  it('does not alter negative numbers', () => {
    expect(toCsv([[-5]])).toBe('-5')
  })
})

describe('estimateRowCount', () => {
  it('counts data rows from newlines', () => {
    expect(estimateRowCount('h\na\nb\n')).toBe(2)
    expect(estimateRowCount('')).toBe(0)
  })
})
