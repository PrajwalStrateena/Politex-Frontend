import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { dashboardKeys, type WardMap } from '@/api/dashboardApi'
import { privacyKeys, privacyService } from '@/api/privacyApi'
import { presetRange } from '@/features/dashboard/hooks/use-date-range'
import { makeUser, renderPage } from '@/test/render'
import { AuditPage } from './audit-page'
import { PrivacyPage } from './privacy-page'
import { WardMapPage } from './ward-map-page'

const operator = makeUser({
  role: 'OPERATOR',
  permissions: ['grievances.view', 'grievances.assign'],
})

describe('AuditPage', () => {
  it('is for administrators only, and asks nothing of the server otherwise', () => {
    const list = vi.spyOn(privacyService, 'settings')
    renderPage(<AuditPage />, { user: operator })
    expect(screen.getByText(/only administrators/i)).toBeInTheDocument()
    expect(list).not.toHaveBeenCalled()
  })

  it('lists who did what in plain words', () => {
    renderPage(<AuditPage />, {
      data: [
        [privacyKeys.auditOptions, { actions: ['REVEAL'], tables: ['complaint'] }],
        [
          privacyKeys.audit({ page: 0, pageSize: 50 }),
          {
            items: [
              {
                id: 1,
                at: '2026-12-18T06:00:00Z',
                action: 'REVEAL',
                table: 'complaint',
                key: 'CMP-0001',
                note: 'citizen mobile and address',
                userCode: 'PA1',
                userName: 'Office PA',
                ip: '10.0.0.5',
              },
            ],
            page: 0,
            pageSize: 50,
            total: 1,
          },
        ],
      ],
    })
    const row = screen.getByText('CMP-0001').closest('tr')!
    expect(within(row).getByText('Showed contact')).toBeInTheDocument()
    expect(within(row).getByText('Office PA')).toBeInTheDocument()
  })
})

describe('PrivacyPage', () => {
  it('finds a citizen’s complaints and erases them only with a reason', async () => {
    vi.spyOn(privacyService, 'erasePreview').mockResolvedValue({
      items: [
        {
          ticketNo: 'CMP-0007',
          receivedAt: '2026-12-01T05:00:00Z',
          statusName: 'Closed',
          categoryName: 'Drinking water',
          placeName: 'Jorvee',
          anonymisedAt: null,
        },
      ],
    })
    const erase = vi
      .spyOn(privacyService, 'erase')
      .mockResolvedValue({ erased: 1, tickets: ['CMP-0007'] })
    renderPage(<PrivacyPage />, {
      data: [
        [
          privacyKeys.settings,
          { retentionClosedDays: null, contactName: null, contactPhone: null, contactEmail: null },
        ],
      ],
    })
    await userEvent.type(screen.getByLabelText('Mobile number'), '98220 12345')
    await userEvent.click(screen.getByRole('button', { name: /find complaints/i }))
    expect(await screen.findByText('CMP-0007')).toBeInTheDocument()
    const confirm = screen.getByRole('button', { name: /delete from 1/i })
    expect(confirm).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/how the citizen asked/i), 'Asked at the office')
    await userEvent.click(confirm)
    expect(erase.mock.calls[0]?.[0]).toEqual({
      mobile: '98220 12345',
      reason: 'Asked at the office',
    })
  })
})

describe('WardMapPage', () => {
  it('lists wards by open complaints and marks the ones not on the map', () => {
    const map: WardMap = {
      ...presetRange('30d'),
      days: 30,
      items: [
        {
          code: 'VIL-JORVEE',
          name: 'Jorvee',
          nameMr: null,
          level: 'village',
          lat: 19.54,
          lon: 74.27,
          boundary: null,
          openComplaints: 6,
          overdueComplaints: 2,
          received: 7,
        },
        {
          code: 'VIL-ZOLE',
          name: 'Zole',
          nameMr: null,
          level: 'village',
          lat: null,
          lon: null,
          boundary: null,
          openComplaints: 1,
          overdueComplaints: 0,
          received: 1,
        },
      ],
    }
    renderPage(<WardMapPage />, { data: [[dashboardKeys.map(presetRange('30d')), map]] })
    const links = screen
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href')?.startsWith('/wards/'))
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/wards/VIL-JORVEE',
      '/wards/VIL-ZOLE',
    ])
    expect(within(links[1]!).getByText('not on map')).toBeInTheDocument()
    expect(screen.getByText('1 of 2 wards on the map')).toBeInTheDocument()
  })
})
