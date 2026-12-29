import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  expenseKeys,
  expensesService,
  type Expense,
  type ExpenseMeta,
  type ExpenseSummary,
} from '@/api/expensesApi'
import { makeUser, renderPage } from '@/test/render'
import { ExpensesPage } from './expenses-page'

const meta: ExpenseMeta = {
  events: [{ value: 3, label: 'Sangamner sabha', date: '2026-12-10' }],
  elections: ['Vidhan Sabha 2029'],
}

const summary: ExpenseSummary = {
  spent: 125_000,
  handedOver: 25_000,
  total: 150_000,
  entries: 3,
  byEvent: [
    {
      id: 3,
      name: 'Sangamner sabha',
      date: '2026-12-10',
      spent: 25_000,
      handedOver: 5_000,
      total: 30_000,
      entries: 2,
    },
  ],
  byElection: [
    {
      name: 'Vidhan Sabha 2029',
      date: '2026-12-12',
      spent: 100_000,
      handedOver: 20_000,
      total: 120_000,
      entries: 2,
    },
  ],
}

const entry = (overrides: Partial<Expense> = {}): Expense => ({
  id: 1,
  kind: 'HANDED_OVER',
  eventId: 3,
  eventTitle: 'Sangamner sabha',
  eventDate: '2026-12-10',
  election: null,
  amount: 5000,
  date: '2026-12-10',
  person: 'Ramesh (karyakarta)',
  note: 'For tea and water',
  enteredBy: 'Operator',
  enteredAt: '2026-12-10T06:00:00Z',
  ...overrides,
})

const noFilters = { search: undefined, kind: undefined, event: undefined, election: undefined }

const data = (items: Expense[] = [entry()]) =>
  [
    [expenseKeys.meta, meta],
    [expenseKeys.summary(noFilters), summary],
    [
      expenseKeys.list({ ...noFilters, page: 0, pageSize: 50 }),
      { items, page: 0, pageSize: 50, total: items.length },
    ],
  ] as [readonly unknown[], unknown][]

describe('ExpensesPage', () => {
  it('is hidden from roles without expenses.view, and asks nothing of the server', () => {
    const list = vi.spyOn(expensesService, 'list')
    renderPage(<ExpensesPage />, {
      route: '/expenses',
      user: makeUser({ role: 'VIEWER', permissions: ['grievances.view'] }),
    })
    expect(screen.getByText(/does not show expenses/i)).toBeInTheDocument()
    expect(list).not.toHaveBeenCalled()
  })

  it('shows totals spent and handed over, per event and per election, and the entries', () => {
    renderPage(<ExpensesPage />, { route: '/expenses', data: data() })
    expect(screen.getByText('₹1,25,000')).toBeInTheDocument()
    expect(screen.getByText('₹25,000')).toBeInTheDocument()
    expect(screen.getByText('₹1,50,000')).toBeInTheDocument()
    const events = screen.getByRole('region', { name: 'By event' })
    expect(within(events).getByText('Sangamner sabha')).toBeInTheDocument()
    expect(within(events).getByText(/handed over ₹5,000/)).toBeInTheDocument()
    const elections = screen.getByRole('region', { name: 'By election' })
    expect(within(elections).getByText('₹1,20,000')).toBeInTheDocument()

    const row = screen.getByRole('row', { name: /Ramesh/ })
    expect(within(row).getByText('Handed over')).toBeInTheDocument()
    expect(within(row).getByText('₹5,000')).toBeInTheDocument()
  })

  it('adds money handed over for an election, and asks who received it', async () => {
    const create = vi.spyOn(expensesService, 'create').mockResolvedValue({ id: 9 })
    renderPage(<ExpensesPage />, { route: '/expenses', data: data() })
    await userEvent.click(screen.getByRole('button', { name: /Add expense/ }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Election' }))
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Handed over' }))
    await userEvent.type(within(dialog).getByLabelText(/^Election/), 'Vidhan Sabha 2029')
    await userEvent.type(within(dialog).getByLabelText(/^Amount/), '20000')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByText('Who was the money handed to?')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await userEvent.type(within(dialog).getByLabelText(/^Handed over to/), 'Suresh')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'HANDED_OVER',
        eventId: null,
        election: 'Vidhan Sabha 2029',
        amount: 20000,
        person: 'Suresh',
      }),
    )
  })

  it('adds money spent on an event without a payee', async () => {
    const create = vi.spyOn(expensesService, 'create').mockResolvedValue({ id: 10 })
    renderPage(<ExpensesPage />, { route: '/expenses', data: data() })
    await userEvent.click(screen.getByRole('button', { name: /Add expense/ }))
    const dialog = screen.getByRole('dialog')
    await userEvent.selectOptions(within(dialog).getByLabelText(/^Event/), '3')
    await userEvent.type(within(dialog).getByLabelText(/^Amount/), '25000')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'SPENT',
        eventId: 3,
        election: null,
        amount: 25000,
        person: null,
      }),
    )
  })
})
