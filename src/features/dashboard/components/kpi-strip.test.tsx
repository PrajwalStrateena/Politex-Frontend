import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { dashboardKeys, dashboardService } from '@/api/dashboardApi'
import { summary } from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { KpiStrip } from './kpi-strip'

describe('KpiStrip', () => {
  it('links each number to the Grievances list with the same rows', () => {
    renderPage(<KpiStrip />, { data: [[dashboardKeys.summary, summary]] })
    const href = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
    expect(href(/^Open: 17$/)).toBe('/grievances?status=open')
    expect(href(/^Overdue: 4$/)).toBe('/grievances?status=open&overdue=1')
    expect(href(/^New today: 3$/)).toBe(
      '/grievances?status=all&from=2026-12-17&to=2026-12-17&sort=-receivedAt',
    )
    expect(href(/^Resolved this week: 6$/)).toBe(
      '/grievances?status=all&resolvedFrom=2026-12-14&resolvedTo=2026-12-17&sort=-updatedAt',
    )
    expect(href(/^Unseen alerts: 2$/)).toBe('/alerts?status=unseen')
  })

  it('shows Overdue in red with the word, and says the date filter does not apply', () => {
    renderPage(<KpiStrip />, { data: [[dashboardKeys.summary, summary]] })
    const overdue = screen.getByRole('link', { name: /^Overdue: 4$/ })
    expect(within(overdue).getByText('Overdue')).toBeInTheDocument()
    expect(within(overdue).getByText('4')).toHaveClass('text-critical')
    expect(screen.getByText(/date filter does not change these numbers/)).toBeInTheDocument()
  })

  it('uses Indian digit grouping', () => {
    renderPage(<KpiStrip />, {
      data: [[dashboardKeys.summary, { ...summary, openComplaints: 289934 }]],
    })
    expect(screen.getByText('2,89,934')).toBeInTheDocument()
  })

  it('shows a skeleton while loading, then an error with Retry', async () => {
    const failing = vi
      .spyOn(dashboardService, 'summary')
      .mockRejectedValue(new Error('Server unavailable'))
    renderPage(<KpiStrip />)
    expect(screen.getByRole('region', { name: 'Complaint numbers' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable')
    failing.mockResolvedValue(summary)
    screen.getByRole('button', { name: 'Retry' }).click()
    expect(await screen.findByRole('link', { name: /^Open: 17$/ })).toBeInTheDocument()
  })
})
