import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { alertKeys, alertsService } from '@/api/alertsApi'
import { alert, alertsPanel } from '@/test/fixtures'
import { makeUser, renderPage } from '@/test/render'
import { AlertsPanel } from './alerts-panel'

const panelData = [[alertKeys.list({ status: 'unseen', pageSize: 3 }), alertsPanel]] as [
  readonly unknown[],
  unknown,
][]

describe('AlertsPanel', () => {
  it('shows each alert with its severity in words and a link to its complaints', () => {
    renderPage(<AlertsPanel />, { data: panelData })
    expect(screen.getByText('Warning')).toBeInTheDocument()
    expect(screen.getByText('Critical')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open CMP-0003/i })).toHaveAttribute(
      'href',
      '/grievances/CMP-0003',
    )
    expect(screen.getByRole('link', { name: /see complaints/i })).toHaveAttribute(
      'href',
      '/grievances?status=open&ward=VIL-JORVEE&category=CAT-WATER',
    )
    expect(screen.getByRole('link', { name: /view all alerts/i })).toHaveAttribute(
      'href',
      '/alerts',
    )
  })

  it('announces the unseen count politely', () => {
    renderPage(<AlertsPanel />, { data: panelData })
    expect(screen.getByText('2 unseen')).toHaveAttribute('aria-live', 'polite')
  })

  it('marks an alert seen', async () => {
    const seen = vi
      .spyOn(alertsService, 'markSeen')
      .mockResolvedValue(alert({ status: 'seen', seenAt: new Date().toISOString() }))
    vi.spyOn(alertsService, 'list').mockResolvedValue({ ...alertsPanel, items: [], total: 0 })
    renderPage(<AlertsPanel />, { data: panelData })
    await userEvent.click(screen.getAllByRole('button', { name: 'Mark seen' })[0]!)
    expect(seen).toHaveBeenCalledWith(1)
    await waitFor(() => expect(screen.getByText('No unseen alerts.')).toBeInTheDocument())
  })

  it('hides Mark seen from roles that cannot act on complaints', () => {
    renderPage(<AlertsPanel />, {
      data: panelData,
      user: makeUser({ role: 'VIEWER', permissions: ['grievances.view', 'reports.view'] }),
    })
    expect(screen.queryByRole('button', { name: 'Mark seen' })).not.toBeInTheDocument()
  })
})
