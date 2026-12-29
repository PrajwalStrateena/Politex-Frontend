import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { masterKeys } from '@/api/mastersApi'
import { workDoneService } from '@/api/workDoneApi'
import { renderPage } from '@/test/render'
import { parsePeople } from './parse-people'
import { SchemeDialog, SchemeStrip } from './scheme-work'

describe('parsePeople', () => {
  it('reads names and mobiles pasted from WhatsApp or Excel', () => {
    expect(
      parsePeople('1. Sunita Thorat 98765 43210\nRahul Gunjal,\t+91 9123456789\n\nAsha Kale'),
    ).toEqual([
      { name: 'Sunita Thorat', mobile: '9876543210' },
      { name: 'Rahul Gunjal', mobile: '9123456789' },
      { name: 'Asha Kale', mobile: '' },
    ])
  })
})

const scheme = {
  id: 4,
  type: 'SCHEME',
  typeName: 'Government scheme benefit',
  typeNameMr: null,
  title: 'PM Awas Yojana: houses sanctioned',
  description: 'First instalment released',
  geoId: 'VIL-A',
  place: 'Talegaon',
  placeMr: null,
  date: '2026-12-10',
  recordedBy: 'Admin',
  people: 10,
  withMobile: 9,
  villages: 1,
}

describe('SchemeStrip', () => {
  it('shows each scheme with the number of people helped and lists them on click', async () => {
    const onPick = vi.fn()
    renderPage(<SchemeStrip active={null} onPick={onPick} canDelete={false} />, {
      data: [[['work-done', 'schemes'], { items: [scheme], page: 0, pageSize: 50, total: 1 }]],
    })
    expect(screen.getByText(/1 schemes · 10 people helped/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /PM Awas Yojana/ }))
    expect(onPick).toHaveBeenCalledWith(scheme)
  })
})

describe('SchemeDialog', () => {
  it('saves the scheme with every person pasted in', async () => {
    const create = vi.spyOn(workDoneService, 'createScheme').mockResolvedValue({ id: 9, people: 2 })
    renderPage(<SchemeDialog onClose={vi.fn()} />, {
      data: [
        [['work-done', 'meta'], { types: [{ value: 'SCHEME', label: 'Scheme', labelMr: null }] }],
        [
          masterKeys.options('geography', { level: 'village' }),
          [{ value: 'VIL-A', label: 'Talegaon' }],
        ],
        [masterKeys.options('geography', { level: 'prabhag' }), []],
        [masterKeys.options('geography', { level: 'ulb' }), []],
      ],
    })
    await userEvent.type(screen.getByLabelText(/Scheme or work/), 'PM Awas Yojana')
    await userEvent.type(screen.getByLabelText(/What was done/), 'Houses sanctioned')
    await userEvent.click(screen.getByRole('button', { name: /Paste a list/ }))
    await userEvent.type(
      screen.getByLabelText(/One person per line/),
      'Sunita Thorat 9876543210{Enter}Rahul Gunjal 9123456789',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Add 2 to the list' }))
    expect(screen.getByRole('button', { name: 'Save 2 people' })).toBeInTheDocument()
    // No village chosen yet: nothing is sent
    await userEvent.click(screen.getByRole('button', { name: 'Save 2 people' }))
    expect(create).not.toHaveBeenCalled()
    expect(screen.getByText('Choose the village or ward')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText(/^Village or ward/), 'VIL-A')
    await userEvent.click(screen.getByRole('button', { name: 'Save 2 people' }))
    expect(create.mock.calls[0]![0]).toMatchObject({
      title: 'PM Awas Yojana',
      geoId: 'VIL-A',
      beneficiaries: [
        { name: 'Sunita Thorat', mobile: '9876543210' },
        { name: 'Rahul Gunjal', mobile: '9123456789' },
      ],
    })
  })

  it('does not save anyone without a mobile number', async () => {
    const create = vi.spyOn(workDoneService, 'createScheme').mockResolvedValue({ id: 9, people: 1 })
    renderPage(<SchemeDialog onClose={vi.fn()} />, {
      data: [
        [['work-done', 'meta'], { types: [{ value: 'SCHEME', label: 'Scheme', labelMr: null }] }],
        [
          masterKeys.options('geography', { level: 'village' }),
          [{ value: 'VIL-A', label: 'Talegaon' }],
        ],
        [masterKeys.options('geography', { level: 'prabhag' }), []],
        [masterKeys.options('geography', { level: 'ulb' }), []],
      ],
    })
    await userEvent.type(screen.getByLabelText(/Scheme or work/), 'PM Awas Yojana')
    await userEvent.type(screen.getByLabelText(/What was done/), 'Houses sanctioned')
    await userEvent.selectOptions(screen.getByLabelText(/^Village or ward/), 'VIL-A')
    await userEvent.type(screen.getByLabelText('Name of person 1'), 'Asha Kale')
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 person' }))
    expect(screen.getByText('1 person needs a 10-digit mobile number')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })
})
