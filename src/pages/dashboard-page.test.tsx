import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { electionData } from '@/test/fixtures'
import { makeUser, renderPage } from '@/test/render'
import { DashboardPage } from './dashboard-page'

describe('DashboardPage', () => {
  it('leads with the dashboard heading, not election history', () => {
    renderPage(<DashboardPage />, { data: electionData })
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    // Election panels moved to /election-history
    expect(screen.queryByText(/MLAs since 1957/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Assembly elections since 1957/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Lok Sabha/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Registered electors/i)).not.toBeInTheDocument()
  })

  it('shows the sitting MLA in one line with the margin in Indian format', () => {
    renderPage(<DashboardPage />, { data: electionData })
    expect(
      screen.getByText('Sitting MLA: Amol Khatal-Patil (Shiv Sena), won 2024 by 10,560 votes.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view election history/i })).toHaveAttribute(
      'href',
      '/election-history',
    )
  })

  it('names the whole constituency by default', () => {
    renderPage(<DashboardPage />, { data: electionData })
    expect(screen.getByText(/across Sangamner/)).toBeInTheDocument()
  })

  it('names the area of a field coordinator', () => {
    renderPage(<DashboardPage />, {
      data: electionData,
      user: makeUser({ role: 'FIELD', geoScope: 'VIL-ASHVI-KD', geoScopeName: 'Ashvi Kd' }),
    })
    expect(screen.getByText(/across Ashvi Kd/)).toBeInTheDocument()
  })
})
