import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { dashboardService } from '@/api/dashboardApi'
import { DashboardPage } from '@/pages/dashboard-page'
import {
  categoryBreakdown,
  departmentBreakdown,
  fullDashboardData,
  trend,
  wardAttention,
} from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { addDays, indiaToday } from '../hooks/use-date-range'

describe('DateRangeFilter', () => {
  it('stores the period in the URL and refetches only the date-filtered blocks', async () => {
    const calls = {
      summary: vi.spyOn(dashboardService, 'summary'),
      needsAction: vi.spyOn(dashboardService, 'needsAction'),
      wards: vi.spyOn(dashboardService, 'wards').mockResolvedValue(wardAttention()),
      trend: vi.spyOn(dashboardService, 'trend').mockResolvedValue(trend),
      breakdown: vi
        .spyOn(dashboardService, 'breakdown')
        .mockImplementation(async (by) =>
          by === 'category' ? categoryBreakdown : departmentBreakdown,
        ),
    }
    const { router } = renderPage(<DashboardPage />, { data: fullDashboardData })
    expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: '7 days' }))
    const today = indiaToday()
    const week = { from: addDays(today, -6), to: today }
    expect(router.state.location.search).toBe(`?from=${week.from}&to=${week.to}`)
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true')

    await waitFor(() => expect(calls.wards).toHaveBeenCalledWith(week, 5))
    expect(calls.trend).toHaveBeenCalledWith(week)
    expect(calls.breakdown).toHaveBeenCalledWith('category', week, 5)
    expect(calls.breakdown).toHaveBeenCalledWith('department', week, 5)
    // Current-state blocks ignore the filter
    expect(calls.summary).not.toHaveBeenCalled()
    expect(calls.needsAction).not.toHaveBeenCalled()
  })

  it('shows date inputs for Custom and goes back to no dates for 30 days', async () => {
    const { router } = renderPage(<DashboardPage />, {
      data: fullDashboardData,
      route: `/?from=${addDays(indiaToday(), -6)}&to=${indiaToday()}`,
    })
    expect(screen.getByLabelText('From')).toHaveClass('hidden')
    await userEvent.click(screen.getByRole('button', { name: 'Custom' }))
    expect(screen.getByLabelText('From')).not.toHaveClass('hidden')
    await userEvent.click(screen.getByRole('button', { name: '30 days' }))
    expect(router.state.location.search).toBe('')
  })
})
