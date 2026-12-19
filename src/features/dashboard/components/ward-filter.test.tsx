import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { dashboardKeys } from '@/api/dashboardApi'
import { summary } from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { KpiStrip } from './kpi-strip'
import { WardFilter } from './ward-filter'

const places = [{ value: 'VIL-JORVEE', label: 'Jorvee', labelMr: null }]
const options = (level: string) => ['masters', 'geography', 'options', { level }]

describe('Ward filter', () => {
  it('keeps the ward in every number link, so Grievances opens on the same rows', () => {
    renderPage(<KpiStrip />, {
      route: '/?ward=VIL-JORVEE',
      data: [[[...dashboardKeys.summary, 'VIL-JORVEE'], { ...summary, ward: 'VIL-JORVEE' }]],
    })
    const href = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
    expect(href(/^Open: 17$/)).toBe('/grievances?status=open&ward=VIL-JORVEE')
    expect(href(/^Overdue: 4$/)).toBe('/grievances?status=open&overdue=1&ward=VIL-JORVEE')
    expect(href(/^Unseen alerts: 2$/)).toBe('/alerts?status=unseen&ward=VIL-JORVEE')
  })

  it('writes the chosen ward to the URL and clears it', async () => {
    const { router } = renderPage(<WardFilter />, {
      data: ['village', 'prabhag', 'ulb'].map((l) => [options(l), l === 'village' ? places : []]),
    })
    await userEvent.selectOptions(screen.getByLabelText('Ward'), 'VIL-JORVEE')
    expect(router.state.location.search).toBe('?ward=VIL-JORVEE')
    await userEvent.click(screen.getByRole('button', { name: 'All wards' }))
    expect(router.state.location.search).toBe('')
  })
})
