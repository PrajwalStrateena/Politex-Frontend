import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import * as csv from '@/lib/csv'
import { renderPage } from '@/test/render'
import { ExportPreview } from './export-preview'

vi.mock('@/lib/csv', async (original) => ({
  ...(await original<typeof csv>()),
  downloadCsv: vi.fn(),
}))

describe('ExportPreview', () => {
  it('shows the Excel sheet first and downloads only when asked', async () => {
    const onClose = vi.fn()
    renderPage(
      <ExportPreview
        kind="excel"
        answer={['| Village | Resolved |', '|---|---|', '| Junegaon | 3 |'].join('\n')}
        question="Draft a speech for the Janata Darbar"
        onClose={onClose}
      />,
    )
    expect(await screen.findByText('Junegaon')).toBeInTheDocument()
    expect(csv.downloadCsv).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: /Download Excel/ }))
    expect(csv.downloadCsv).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalled()
  })
})
