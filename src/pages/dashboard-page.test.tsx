import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { dashboardKeys, dashboardService } from '@/api/dashboardApi'
import { electionData, fullDashboardData as dashboardData, summary } from '@/test/fixtures'
import { makeUser, renderPage } from '@/test/render'
import { DashboardPage } from './dashboard-page'

const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('DashboardPage', () => {
  it('leads with complaints: numbers, then what needs action, then alerts', () => {
    renderPage(<DashboardPage />, { data: dashboardData })
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    const order = [
      screen.getByRole('region', { name: 'Complaint numbers' }),
      screen.getByRole('region', { name: 'Needs action today' }),
      screen.getByRole('region', { name: 'Alerts' }),
    ]
    for (let i = 1; i < order.length; i++) {
      expect(
        order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    }
    expect(headings()).toEqual([
      'Needs action today',
      'Alerts',
      'Wards needing attention',
      'Received vs resolved',
      'By category',
      'By government office',
    ])
  })

  it('keeps election history off the dashboard except the MLA line', () => {
    renderPage(<DashboardPage />, { data: dashboardData })
    expect(screen.queryByText(/MLAs since 1957/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Registered electors/i)).not.toBeInTheDocument()
    expect(
      screen.getByText('Sitting MLA: Amol Khatal-Patil (Shiv Sena), won 2024 by 10,560 votes.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view election history/i })).toHaveAttribute(
      'href',
      '/election-history',
    )
  })

  it('puts the work list first for operators', () => {
    renderPage(<DashboardPage />, {
      data: dashboardData,
      user: makeUser({ role: 'OPERATOR', permissions: ['grievances.view', 'grievances.assign'] }),
    })
    const needs = screen.getByRole('region', { name: 'Needs action today' })
    const numbers = screen.getByRole('region', { name: 'Complaint numbers' })
    expect(needs.compareDocumentPosition(numbers) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows the empty state with both actions when there are no complaints', () => {
    renderPage(<DashboardPage />, {
      data: [
        ...dashboardData,
        [dashboardKeys.summary, { ...summary, totalComplaints: 0, openComplaints: 0 }],
      ],
    })
    expect(screen.getByRole('heading', { name: 'No complaints yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /add first complaint/i })).toHaveAttribute(
      'href',
      '/grievances?new=1',
    )
    expect(screen.getByRole('link', { name: /import register/i })).toHaveAttribute(
      'href',
      '/grievances/import',
    )
    expect(screen.queryByRole('region', { name: 'Needs action today' })).not.toBeInTheDocument()
  })

  it('keeps the other blocks when one block fails', async () => {
    vi.spyOn(dashboardService, 'needsAction').mockRejectedValue(new Error('Timed out'))
    const data = dashboardData.filter(([key]) => key !== dashboardKeys.needsAction)
    renderPage(<DashboardPage />, { data })
    expect(await screen.findByRole('alert')).toHaveTextContent('Timed out')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Open: 17$/ })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Alerts' })).toBeInTheDocument()
  })

  it('names a field coordinator’s area and shows no contact details', () => {
    const { container } = renderPage(<DashboardPage />, {
      data: [...dashboardData, [dashboardKeys.summary, { ...summary, areaName: 'Ashvi Kd' }]],
      user: makeUser({
        role: 'FIELD',
        permissions: ['grievances.view', 'cadre.manage'],
        geoScope: 'VIL-ASHVI-KD',
        geoScopeName: 'Ashvi Kd',
      }),
    })
    expect(screen.getByText(/across Ashvi Kd/)).toBeInTheDocument()
    // Blocks still shown for their area; the office breakdown is left out
    expect(screen.getByRole('heading', { name: 'By category' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'By government office' })).not.toBeInTheDocument()
    // Each piece of text on its own (textContent would glue neighbouring numbers together)
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT)
    const texts: string[] = []
    while (walker.nextNode()) texts.push(walker.currentNode.textContent ?? '')
    const contact = texts.filter((s) => /\d{10}|\*{4,}\d{4}|citizen/i.test(s.replace(/\s/g, '')))
    expect(contact).toEqual([])
  })

  it('shows when the data was last updated', () => {
    renderPage(<DashboardPage />, { data: electionData.concat(dashboardData) })
    expect(screen.getByText(/^Updated \d{2}:\d{2}$/)).toBeInTheDocument()
  })
})
