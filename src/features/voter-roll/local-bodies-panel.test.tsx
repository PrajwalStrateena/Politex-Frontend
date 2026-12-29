import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { localBodyService, type LocalBodies } from '@/api/voterRollApi'
import { renderPage } from '@/test/render'
import { LocalBodiesPanel } from './local-bodies-panel'

const village = (code: string, name: string, electors: number) => ({
  code,
  name,
  nameMr: null,
  electors,
  male: electors / 2,
  female: electors / 2,
  partNumbers: [1],
  sharedParts: [],
})

const tree: LocalBodies = {
  acNumber: 217,
  electors: 1000,
  rural: { electors: 1000, male: 500, female: 500, partNumbers: [1, 2] },
  urban: { electors: 0, male: 0, female: 0, partNumbers: [] },
  panchayatSamitis: [
    {
      code: 'TAL-SANGAMNER',
      name: 'Sangamner tehsil',
      nameMr: null,
      electors: 1000,
      male: 500,
      female: 500,
      partNumbers: [1, 2],
      villageCount: 2,
      gats: [
        {
          code: 'ZP-TALEGAON',
          name: 'Talegaon gat',
          nameMr: 'तळेगाव गट',
          electors: 600,
          male: 300,
          female: 300,
          partNumbers: [1],
          gans: [
            {
              code: 'GAN-TALEGAON',
              name: 'Talegaon gan',
              nameMr: null,
              electors: 600,
              male: 300,
              female: 300,
              partNumbers: [1],
              villages: [village('VIL-DEVKAVTHE', 'Devkauthe', 600)],
            },
          ],
        },
      ],
      unassigned: [village('VIL-NIMGAON', 'Nimgaon', 400)],
    },
  ],
  nagarParishads: [
    {
      code: 'ULB-SANGAMNER',
      name: 'Sangamner Municipal Council',
      nameMr: null,
      electors: 0,
      male: 0,
      female: 0,
      partNumbers: [],
      partFrom: 131,
      partTo: 178,
      prabhags: [],
      unassignedParts: [],
    },
  ],
  unlinkedParts: [],
}

const data = [[['voter-roll', 'local-bodies'], tree]] as [readonly unknown[], unknown][]

describe('LocalBodiesPanel', () => {
  it('shows gats, gans and villages with electors, and lists a gan’s voters on click', async () => {
    const onPick = vi.fn()
    renderPage(<LocalBodiesPanel area="rural" onArea={vi.fn()} active={null} onPick={onPick} />, {
      data,
    })
    expect(screen.getByText('तळेगाव गट')).toBeInTheDocument()
    expect(screen.getByText('1 of 2 villages placed in a gan')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Talegaon gan' }))
    expect(onPick).toHaveBeenCalledWith('GAN-TALEGAON', 'Talegaon gan')
  })

  it('adds an unassigned village to a gan', async () => {
    const setGan = vi.spyOn(localBodyService, 'setGan').mockResolvedValue({})
    renderPage(<LocalBodiesPanel area="rural" onArea={vi.fn()} active={null} onPick={vi.fn()} />, {
      data,
    })
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Add a village to Talegaon gan' }),
      'VIL-NIMGAON',
    )
    expect(setGan).toHaveBeenCalledWith('VIL-NIMGAON', 'GAN-TALEGAON')
  })

  it('switches area from the tabs, which filter the voter list', async () => {
    const onArea = vi.fn()
    renderPage(<LocalBodiesPanel area="rural" onArea={onArea} active={null} onPick={vi.fn()} />, {
      data,
    })
    const tabs = screen.getByRole('tablist', { name: 'Local body' })
    expect(within(tabs).getByRole('tab', { name: /Zilla Parishad/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await userEvent.click(within(tabs).getByRole('tab', { name: /Nagar Parishad/ }))
    expect(onArea).toHaveBeenCalledWith('urban')
  })

  it('shows the town with what is missing', () => {
    renderPage(<LocalBodiesPanel area="urban" onArea={vi.fn()} active={null} onPick={vi.fn()} />, {
      data,
    })
    expect(screen.getByText(/No part of the town.s roll is loaded yet/)).toBeInTheDocument()
    expect(screen.getByText('No prabhags entered yet')).toBeInTheDocument()
    expect(screen.queryByText('तळेगाव गट')).not.toBeInTheDocument()
  })
})
