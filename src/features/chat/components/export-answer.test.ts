import { describe, expect, it, vi } from 'vitest'
import { mastersService } from '@/api/mastersApi'
import { reportsService } from '@/api/reportsApi'
import * as csv from '@/lib/csv'
import { downloadExcel } from './export-answer'

vi.mock('@/lib/csv', async (original) => ({
  ...(await original<typeof csv>()),
  downloadCsv: vi.fn(),
}))

describe('downloadExcel', () => {
  it('puts the answer tables and the people behind them, for the village and period asked, in one file', async () => {
    vi.spyOn(mastersService, 'options').mockResolvedValue([{ value: 'VIL-J', label: 'Junegaon' }])
    const people = vi.spyOn(reportsService, 'people').mockResolvedValue({
      title: 'Complaints resolved – Junegaon',
      columns: [
        { key: 'name', label: 'Citizen name' },
        { key: 'mobile', label: 'Mobile' },
      ],
      rows: [{ name: 'Sunita Thorat', mobile: '9876543210' }],
      fullNumbers: true,
      truncated: false,
    })
    const count = await downloadExcel(
      ['| Issue | Resolved |', '|---|---|', '| Water | 3 |'].join('\n'),
      'Complaints resolved this month in Junegaon',
    )
    expect(count).toBe(1)
    expect(people.mock.calls[0]![0]).toMatchObject({ kind: 'resolved', place: 'VIL-J' })
    const text = vi.mocked(csv.downloadCsv).mock.calls[0]![1]
    expect(text).toContain('Water,3')
    expect(text).toContain('Sunita Thorat,9876543210')
  })

  it('does not list people for a question that is not about the records', async () => {
    const people = vi.spyOn(reportsService, 'people')
    await downloadExcel('A speech text', 'Draft a speech for the Janata Darbar')
    expect(people).not.toHaveBeenCalled()
  })
})
