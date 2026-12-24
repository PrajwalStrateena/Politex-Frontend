import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderPage } from '@/test/render'
import { CommandPalette } from './command-palette'

describe('CommandPalette (Ctrl+K)', () => {
  it('opens with Ctrl+K and opens a complaint by its number', async () => {
    const { router } = renderPage(<CommandPalette />, {
      routes: [{ path: '/grievances/:ticket', element: <p>complaint page</p> }],
    })
    await userEvent.keyboard('{Control>}k{/Control}')
    const input = await screen.findByPlaceholderText(/complaint number/)
    await userEvent.type(input, '34')
    await userEvent.click(screen.getByText('Open complaint CMP-0034'))
    expect(router.state.location.pathname).toBe('/grievances/CMP-0034')
  })

  it('lists the pages, including the Masters sub-menu', async () => {
    renderPage(<CommandPalette />)
    await userEvent.click(screen.getByRole('button', { name: /Search/ }))
    expect(await screen.findByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Priorities')).toBeInTheDocument()
  })
})
