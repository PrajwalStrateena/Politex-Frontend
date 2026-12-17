import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { dashboardKeys } from '@/api/dashboardApi'
import { needsAction, needsItem } from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { topRows } from '../lib'
import { NeedsActionList } from './needs-action-list'

const tickets = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0]!.textContent)

describe('NeedsActionList', () => {
  it('puts overdue first, then the earliest due date, and shows at most 5 rows', () => {
    renderPage(<NeedsActionList />, { data: [[dashboardKeys.needsAction, needsAction]] })
    expect(tickets()).toEqual(['CMP-0003', 'CMP-0004', 'CMP-0011', 'CMP-0010', 'CMP-0012'])
    expect(screen.getByText('Showing 5 of 7')).toBeInTheDocument()
  })

  it('caps the list even if the server sends more', () => {
    const many = Array.from({ length: 9 }, (_, i) => needsItem({ ticketNo: `CMP-${100 + i}` }))
    expect(topRows(many)).toHaveLength(5)
  })

  it('labels priority and due date in words, not colour alone', () => {
    renderPage(<NeedsActionList />, { data: [[dashboardKeys.needsAction, needsAction]] })
    const first = screen.getAllByRole('row')[1]!
    // Shown once for phones (under the place) and once in its own column
    expect(within(first).getAllByText('Critical')).toHaveLength(2)
    expect(within(first).getByText(/^Overdue 2 d$/)).toBeInTheDocument()
    expect(within(screen.getAllByRole('row')[3]!).getByText(/^in 2 h$/)).toBeInTheDocument()
    expect(within(screen.getAllByRole('row')[3]!).getByText('Ravi Shinde')).toBeInTheDocument()
  })

  it('opens the complaint when a row is clicked', async () => {
    const { router } = renderPage(<NeedsActionList />, {
      data: [[dashboardKeys.needsAction, needsAction]],
      routes: [{ path: '/grievances/:ticket', element: <p>complaint page</p> }],
    })
    await userEvent.click(screen.getAllByRole('row')[1]!)
    expect(router.state.location.pathname).toBe('/grievances/CMP-0003')
  })

  it('links "View all" to open complaints by due date', () => {
    renderPage(<NeedsActionList />, { data: [[dashboardKeys.needsAction, needsAction]] })
    expect(screen.getByRole('link', { name: /view all open complaints/i })).toHaveAttribute(
      'href',
      '/grievances?status=open&sort=dueAt',
    )
  })

  it('says so when nothing needs action', () => {
    renderPage(<NeedsActionList />, {
      data: [[dashboardKeys.needsAction, { total: 0, items: [] }]],
    })
    expect(screen.getByText('Nothing needs action today.')).toBeInTheDocument()
  })
})
