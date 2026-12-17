import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { dashboardKeys } from '@/api/dashboardApi'
import { defaultRange, wardAttention } from '@/test/fixtures'
import { renderPage } from '@/test/render'
import { wardChange } from '../lib'
import { WardAttentionTable } from './ward-attention-table'

const key = dashboardKeys.wards(defaultRange)

describe('wardChange', () => {
  it('uses a percentage only when the previous count is 5 or more', () => {
    expect(wardChange(12, 8)).toEqual({ direction: 'up', value: '50%' })
    expect(wardChange(3, 1)).toEqual({ direction: 'up', value: '2' })
    expect(wardChange(1, 4)).toEqual({ direction: 'down', value: '3' })
    expect(wardChange(2, 2)).toEqual({ direction: 'same', value: '0' })
  })
})

describe('WardAttentionTable', () => {
  it('lists wards with open, overdue and the change in words', () => {
    renderPage(<WardAttentionTable />, { data: [[key, wardAttention()]] })
    expect(screen.getByRole('heading', { name: 'Wards needing attention' })).toBeInTheDocument()
    expect(screen.getByText('vs previous 30 days')).toBeInTheDocument()
    const [, ashvi, jorvee, sakur] = screen.getAllByRole('row')
    expect(within(ashvi!).getByText('Up 50%')).toBeInTheDocument()
    expect(within(jorvee!).getByText('Up 2')).toBeInTheDocument()
    expect(within(sakur!).getByText('No change')).toBeInTheDocument()
  })

  it('opens the ward’s open complaints from a row', async () => {
    const { router } = renderPage(<WardAttentionTable />, {
      data: [[key, wardAttention()]],
      routes: [{ path: '/grievances', element: <p>list</p> }],
    })
    expect(screen.getByRole('link', { name: 'Jorvee' })).toHaveAttribute(
      'href',
      '/grievances?status=open&ward=VIL-JORVEE',
    )
    await userEvent.click(screen.getAllByRole('row')[1]!)
    expect(router.state.location.search).toBe('?status=open&ward=VIL-ASHVI-KD')
  })

  it('becomes "My villages" for field staff with several villages', () => {
    renderPage(<WardAttentionTable />, {
      data: [[key, wardAttention({ scope: 'area', placeCount: 4 })]],
    })
    expect(screen.getByRole('heading', { name: 'My villages' })).toBeInTheDocument()
  })

  it('is left out for field staff with a single village', () => {
    const { container } = renderPage(<WardAttentionTable />, {
      data: [[key, wardAttention({ scope: 'area', placeCount: 1 })]],
    })
    expect(container).toBeEmptyDOMElement()
  })
})
