import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { duration } from '@/features/dashboard/lib'
import { useLanguageStore } from '@/lib/i18n'
import { fullDashboardData } from '@/test/fixtures'
import { makeUser, renderPage } from '@/test/render'
import { DashboardPage } from './dashboard-page'

const operator = makeUser({
  code: 'OP1',
  role: 'OPERATOR',
  permissions: ['grievances.view', 'grievances.assign'],
})

describe('DashboardPage on phones', () => {
  it('keeps breakdowns and the MLA line behind "Show more"', async () => {
    renderPage(<DashboardPage />, { data: fullDashboardData })
    const toggle = screen.getByRole('button', { name: /show more/i })
    const more = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(more).toHaveClass('max-sm:hidden')
    expect(within(more).getByRole('heading', { name: 'By category' })).toBeInTheDocument()
    expect(within(more).getByText(/Sitting MLA/)).toBeInTheDocument()
    // Blocks 1-3 stay outside it
    expect(within(more).queryByRole('heading', { name: 'Needs action today' })).toBeNull()
    expect(within(more).queryByRole('heading', { name: 'Wards needing attention' })).toBeNull()

    await userEvent.click(toggle)
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(more).not.toHaveClass('max-sm:hidden')
  })
})

describe('Hide breakdowns (operators)', () => {
  it('hides the breakdowns and remembers it for that person', async () => {
    const first = renderPage(<DashboardPage />, { data: fullDashboardData, user: operator })
    await userEvent.click(screen.getByRole('button', { name: 'Hide breakdowns' }))
    expect(screen.queryByRole('heading', { name: 'By category' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show breakdowns' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    first.unmount()

    renderPage(<DashboardPage />, { data: fullDashboardData, user: operator })
    expect(screen.queryByRole('heading', { name: 'By category' })).not.toBeInTheDocument()
  })

  it('is not offered to other roles', () => {
    renderPage(<DashboardPage />, { data: fullDashboardData })
    expect(screen.queryByRole('button', { name: 'Hide breakdowns' })).not.toBeInTheDocument()
  })
})

describe('Marathi', () => {
  it('translates labels and units but keeps 0-9 digits', () => {
    useLanguageStore.setState({ byUser: { MLA1: 'mr' } })
    renderPage(<DashboardPage />, { data: fullDashboardData })
    expect(screen.getByRole('heading', { level: 1, name: 'डॅशबोर्ड' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'आज कार्यवाही आवश्यक' })).toBeInTheDocument()
    expect(screen.getAllByText('2 दिवस पासून मुदत उलटली').length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toMatch(/[०-९]/)
    useLanguageStore.setState({ byUser: {} })
  })

  it('formats durations with the given units', () => {
    expect(duration(-50 * 3_600_000)).toBe('2 d')
    expect(duration(3 * 3_600_000, { min: 'मि', h: 'तास', d: 'दिवस' })).toBe('3 तास')
  })
})
