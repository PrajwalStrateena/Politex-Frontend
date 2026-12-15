import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/render-with-providers'
import { MaskedCell, PriorityChip, SlaCell, StatusChip } from './cells'
import { maskValue } from './column-utils'

describe('cells', () => {
  it('masks all but the last four digits', () => {
    expect(maskValue('98220 13210')).toBe('••••••3210')
    expect(maskValue('123')).toBe('•••')
  })

  it('reveals a masked value only with permission', async () => {
    const { user, unmount } = renderWithProviders(
      <MaskedCell value="9822013210" label="Mobile" canReveal />,
    )
    expect(screen.getByText('••••••3210')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reveal Mobile' }))
    expect(screen.getByText('9822013210')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hide Mobile' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    unmount()

    renderWithProviders(<MaskedCell value="9822013210" label="Mobile" canReveal={false} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('labels status and priority with text, not colour alone', () => {
    renderWithProviders(
      <>
        <StatusChip active={false} />
        <PriorityChip priority="critical" />
      </>,
    )
    expect(screen.getByText('Inactive')).toBeInTheDocument()
    expect(screen.getByText('Critical')).toBeInTheDocument()
  })

  it('shows SLA length, time remaining and overdue', () => {
    const now = new Date('2026-12-15T10:00:00Z')
    renderWithProviders(
      <>
        <SlaCell hours={72} />
        <SlaCell hours={24} dueAt="2026-12-15T15:00:00Z" now={now} />
        <SlaCell hours={24} dueAt="2026-12-15T07:00:00Z" now={now} />
      </>,
    )
    expect(screen.getByText('3 days')).toBeInTheDocument()
    expect(screen.getByText('Due in 5 hours')).toBeInTheDocument()
    expect(screen.getByText('Overdue by 3 hours')).toBeInTheDocument()
  })
})
