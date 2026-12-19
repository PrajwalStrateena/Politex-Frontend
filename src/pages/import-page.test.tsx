import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { importKeys, importsService, type ImportDetail } from '@/api/importsApi'
import { renderPage } from '@/test/render'
import { ImportPage } from './import-page'

const uploaded = {
  id: 7,
  fileName: 'register.csv',
  fileType: 'csv',
  encoding: 'utf-8',
  status: 'PENDING',
  totalRows: 2,
  importedRows: 0,
  duplicateRows: 0,
  failedRows: 0,
  startedAt: '2026-12-18T06:00:00Z',
  finishedAt: null,
  uploadedBy: 'MLA1',
  uploadedByName: 'Test MLA',
  headers: ['दिनांक', 'गाव', 'तक्रार'],
  mapping: { receivedAt: 'दिनांक', place: 'गाव', description: 'तक्रार' },
  defaults: {},
  warning: null,
  legacyFonts: { तक्रार: 'krutidev' },
  convert: ['तक्रार'],
  sample: [{ दिनांक: '15/12/2026', गाव: 'Ashvi Khurd', तक्रार: 'xkokr ik.kh ukgh' }],
  sampleConverted: { गाव: ['आशवी खुर्द'], तक्रार: ['गावात पाणी नाही'] },
  fields: {},
} as unknown as ImportDetail

describe('ImportPage: old Marathi fonts', () => {
  it('ticks the Kruti Dev column, shows it converted and sends the choice with the check', async () => {
    const preview = vi
      .spyOn(importsService, 'preview')
      .mockResolvedValue({ ...uploaded, counts: {}, rows: [] } as never)
    renderPage(<ImportPage />, {
      route: '/?batch=7',
      data: [
        [importKeys.detail(7), uploaded],
        [['complaints', 'meta'], { categories: [] }],
      ],
    })

    const kruti = screen.getByRole('checkbox', { name: /तक्रार/ })
    expect(kruti).toBeChecked()
    expect(screen.getByText('Typed in Kruti Dev')).toBeInTheDocument()
    // The complaint field's example reads as Marathi once converted
    expect(screen.getAllByText(/गावात पाणी नाही/).length).toBeGreaterThan(0)
    // English place names are offered but not ticked
    expect(screen.getByRole('checkbox', { name: /^गाव/ })).not.toBeChecked()

    await userEvent.click(screen.getByRole('button', { name: /clean and check rows/i }))
    expect(preview).toHaveBeenCalledWith(7, expect.objectContaining({ convert: ['तक्रार'] }))
  })
})
