import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { dashboardKeys } from '@/api/dashboardApi'
import { categoryBreakdown, defaultRange, trend } from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { BreakdownBarsCard } from './breakdown-bars-card'
import { TrendChartCard } from './trend-chart-card'

describe('TrendChartCard', () => {
  it('draws the chart, says the same in words, and shows a table on request', async () => {
    renderPage(<TrendChartCard />, { data: [[dashboardKeys.trend(defaultRange), trend]] })
    expect(
      screen.getByRole('img', { name: /line chart of complaints received and resolved/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/17 received and 9 resolved between/)).toBeInTheDocument()
    expect(screen.getByText(/Busiest day: .* with 6 received/)).toBeInTheDocument()
    const toggle = screen.getByRole('button', { name: 'Show table' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(31) // header + 30 days
    expect(screen.getByRole('button', { name: 'Hide table' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })
})

describe('BreakdownBarsCard', () => {
  it('links each bar to the list with the same category and dates', () => {
    renderPage(<BreakdownBarsCard by="category" />, {
      data: [[dashboardKeys.breakdown('category', defaultRange), categoryBreakdown]],
    })
    expect(screen.getByRole('heading', { name: 'By category' })).toBeInTheDocument()
    const water = screen.getByRole('link', {
      name: 'Drinking water / tanker: 8 complaints. Open the list.',
    })
    expect(water).toHaveAttribute(
      'href',
      `/grievances?status=all&category=CAT-WATER&from=${defaultRange.from}&to=${defaultRange.to}&sort=-receivedAt`,
    )
    // "Other" is a total, not a list
    expect(screen.getByText('Other (3)')).toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('says so when nothing was received', () => {
    renderPage(<BreakdownBarsCard by="category" />, {
      data: [
        [
          dashboardKeys.breakdown('category', defaultRange),
          { ...categoryBreakdown, total: 0, items: [], other: { received: 0, groups: 0 } },
        ],
      ],
    })
    expect(screen.getByText('No complaints received in this period.')).toBeInTheDocument()
  })
})
