import { screen, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/render-with-providers'
import { StyleguideGridPage } from './styleguide-grid-page'

describe('StyleguideGridPage', () => {
  it('shows the grid in loading, empty, error, selected and live states', async () => {
    renderWithProviders(<StyleguideGridPage />)

    expect(screen.getByRole('heading', { name: /data grid styleguide/i })).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Loading example' })).getByText('Loading…'),
    ).toBeInTheDocument()

    const empty = screen.getByRole('region', { name: 'Empty example' })
    expect(await within(empty).findByText('No officers yet')).toBeInTheDocument()
    expect(within(empty).getByRole('button', { name: 'Add officer' })).toBeInTheDocument()

    const error = screen.getByRole('region', { name: 'Error example' })
    expect(await within(error).findByRole('button', { name: 'Retry' })).toBeInTheDocument()

    const selected = screen.getByRole('region', { name: 'Selection example' })
    expect(await within(selected).findByText('3 selected')).toBeInTheDocument()

    const live = screen.getByRole('region', { name: 'Officers' })
    expect(await within(live).findByText('Showing 1–25 of 57')).toBeInTheDocument()
  })
})
