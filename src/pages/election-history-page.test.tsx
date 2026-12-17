import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { electionData } from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { ElectionHistoryPage } from './election-history-page'

describe('ElectionHistoryPage', () => {
  it('shows every election panel under a plain title', () => {
    renderPage(<ElectionHistoryPage />, { data: electionData })
    expect(screen.getByRole('heading', { level: 1, name: 'Election history' })).toBeInTheDocument()
    for (const title of [
      'Assembly result 2024',
      'MLAs since 1957',
      'Assembly elections since 1957',
      'Shirdi (SC) Lok Sabha',
      'Constituency facts',
    ]) {
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument()
    }
    // No decorative mnemonic tags
    for (const tag of ['RSLT', 'MLA', 'HIST', 'LS', 'PROF']) {
      expect(screen.queryByText(tag, { exact: true })).not.toBeInTheDocument()
    }
  })

  it('gives full candidate names as tooltips and dates each source', () => {
    renderPage(<ElectionHistoryPage />, { data: electionData })
    const result = screen.getByRole('region', { name: 'Assembly result 2024' })
    expect(within(result).getByTitle('Abdulaziz Ahmedsharif Vohara')).toBeInTheDocument()
    expect(
      within(result).getByText(/1,360 valid votes went to other candidates/),
    ).toBeInTheDocument()
    expect(within(result).getByText(/last updated 16 Dec 2026/)).toBeInTheDocument()
    const facts = screen.getByRole('region', { name: 'Constituency facts' })
    expect(within(facts).getByText('2,89,934')).toBeInTheDocument()
    expect(within(facts).getByText(/last updated 16 Dec 2026/)).toBeInTheDocument()
  })
})
