import { describe, expect, it } from 'vitest'
import { pageBreaks } from './export-answer'

describe('pageBreaks', () => {
  it('ends pages under a row, never through one', () => {
    // Rows end every 30px; pages hold 100px
    const rows = Array.from({ length: 10 }, (_, i) => (i + 1) * 30)
    expect(pageBreaks(rows, 300, 100)).toEqual([90, 180, 270, 300])
  })
  it('cuts a block taller than a page at the page height', () => {
    expect(pageBreaks([250], 250, 100)).toEqual([100, 200, 250])
  })
  it('keeps a short report on one page', () => {
    expect(pageBreaks([20, 40], 60, 100)).toEqual([60])
  })
})
