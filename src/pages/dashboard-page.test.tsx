import { render, screen } from '@testing-library/react'
import { DashboardPage } from './dashboard-page'

describe('DashboardPage', () => {
  it('renders the command center dashboard', () => {
    render(<DashboardPage />)
    expect(screen.getByRole('heading', { name: /command center/i })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /polling average/i })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /district battleground/i })).toBeInTheDocument()
    expect(screen.getByText('Poll average')).toBeInTheDocument()
  })
})
