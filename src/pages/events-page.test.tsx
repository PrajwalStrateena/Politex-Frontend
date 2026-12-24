import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { eventKeys, eventsService, type PolitexEvent } from '@/api/eventsApi'
import { makeUser, renderPage } from '@/test/render'
import { EventsPage } from './events-page'

// December 2026 starts on a Tuesday: the Monday-first grid runs 30 Nov – 3 Jan
const range = { from: '2026-11-30', to: '2027-01-03' }

const event = (overrides: Partial<PolitexEvent>): PolitexEvent => ({
  id: 1,
  type: 'WEDDING',
  typeName: 'Wedding / family function',
  typeNameMr: null,
  title: 'Patil wedding',
  // 6:30 pm India time
  startsAt: '2026-12-20T13:00:00Z',
  endsAt: null,
  venue: 'Mangal karyalay',
  geoId: null,
  place: null,
  placeMr: null,
  status: 'INVITED',
  remindMinutes: 60,
  inviterName: 'Ramesh Patil',
  inviterOrg: 'Patil family',
  inviterMobile: '9822013210',
  invitedOn: '2026-12-10',
  notes: null,
  recordedBy: null,
  updatedAt: '2026-12-10T05:00:00Z',
  ...overrides,
})

const withEvents = (items: PolitexEvent[]) =>
  [
    [eventKeys.list(range), { items }],
    [eventKeys.summary, { pending: 1, today: 0, nextWeek: 2 }],
  ] as [readonly unknown[], unknown][]

describe('EventsPage', () => {
  it('is hidden from roles without events.view, and asks nothing of the server', () => {
    const list = vi.spyOn(eventsService, 'list')
    renderPage(<EventsPage />, {
      route: '/events?date=2026-12-20',
      user: makeUser({ role: 'VIEWER', permissions: ['grievances.view'] }),
    })
    expect(screen.getByText(/does not allow seeing the MLA/i)).toBeInTheDocument()
    expect(list).not.toHaveBeenCalled()
  })

  it('marks the event on its day with the India time, and lists it for the chosen day', () => {
    renderPage(<EventsPage />, { route: '/events?date=2026-12-20', data: withEvents([event({})]) })
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
    const cell = screen.getByRole('button', { name: /Sunday, 20 December, 1 event$/ })
    expect(within(cell).getByText('6:30 pm')).toBeInTheDocument()
    expect(within(cell).getByText(/Patil wedding/)).toBeInTheDocument()

    const card = screen.getByRole('heading', { name: 'Patil wedding' }).closest('article')!
    expect(within(card).getByText(/Invited by Ramesh Patil/)).toBeInTheDocument()
    expect(within(card).getByText('9822013210')).toBeInTheDocument()
    expect(screen.getByText(/1 invitations awaiting reply/)).toBeInTheDocument()
  })

  it('accepts an invitation from the day panel', async () => {
    const setStatus = vi
      .spyOn(eventsService, 'setStatus')
      .mockResolvedValue({ id: 1, status: 'ACCEPTED' })
    renderPage(<EventsPage />, { route: '/events?date=2026-12-20', data: withEvents([event({})]) })
    await userEvent.click(screen.getByRole('button', { name: /Accept/ }))
    expect(setStatus).toHaveBeenCalledWith(1, 'ACCEPTED')
  })

  it('warns when two events on the day overlap', () => {
    renderPage(<EventsPage />, {
      route: '/events?date=2026-12-20',
      data: withEvents([
        event({ id: 1, status: 'ACCEPTED' }),
        event({
          id: 2,
          title: 'Booth meeting',
          startsAt: '2026-12-20T13:30:00Z',
          inviterName: null,
        }),
        // A declined one never clashes
        event({ id: 3, title: 'Cricket final', status: 'DECLINED', inviterName: null }),
      ]),
    })
    const card = screen.getByRole('heading', { name: 'Patil wedding' }).closest('article')!
    expect(within(card).getByText('Same time as Booth meeting')).toBeInTheDocument()
  })

  it('hides add, accept and edit from roles that may only look', () => {
    renderPage(<EventsPage />, {
      route: '/events?date=2026-12-20',
      user: makeUser({ permissions: ['grievances.view', 'events.view'] }),
      data: withEvents([event({})]),
    })
    expect(screen.queryByRole('button', { name: /Add event/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Accept/ })).not.toBeInTheDocument()
  })

  it('asks before deleting, in the app’s own confirmation dialog', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    const remove = vi.spyOn(eventsService, 'remove').mockResolvedValue(undefined)
    renderPage(<EventsPage />, { route: '/events?date=2026-12-20', data: withEvents([event({})]) })
    await userEvent.click(screen.getByRole('button', { name: 'Delete Patil wedding' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete event?' })
    expect(remove).not.toHaveBeenCalled()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    expect(remove.mock.calls[0]?.[0]).toBe(1)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('shows what is missing under each field, like the other forms', async () => {
    const create = vi.spyOn(eventsService, 'create')
    renderPage(<EventsPage />, {
      route: '/events?date=2026-12-20',
      data: [...withEvents([]), [eventKeys.meta, { types: [] }]],
    })
    await userEvent.click(screen.getByRole('button', { name: /Add event/ }))
    const dialog = screen.getByRole('dialog', { name: 'Add event' })
    // Only the event, its date, and who invited
    expect(
      within(dialog)
        .getAllByRole('textbox')
        .concat(within(dialog).getAllByRole('combobox'))
        .map((el) => el.id.split('-').pop()),
    ).toEqual(expect.arrayContaining(['inviterName', 'inviterMobile', 'type', 'geoId']))
    expect(within(dialog).queryByLabelText(/Venue|Status|Ends|Reminder|Notes/)).toBeNull()
    expect(within(dialog).getByLabelText(/Event date/)).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByText('Choose the event')).toBeInTheDocument()
    expect(within(dialog).getByText('Enter the name')).toBeInTheDocument()
    expect(within(dialog).getByText('Enter the mobile number')).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/Mobile/)).toHaveAttribute('aria-invalid', 'true')
    expect(create).not.toHaveBeenCalled()
  })

  it('saves the event with who invited; the title is left to the API', async () => {
    const create = vi.spyOn(eventsService, 'create').mockResolvedValue({ id: 9 })
    renderPage(<EventsPage />, {
      route: '/events?date=2026-12-20',
      data: [
        ...withEvents([]),
        [eventKeys.meta, { types: [{ value: 'WEDDING', label: 'Wedding', labelMr: null }] }],
      ],
    })
    await userEvent.click(screen.getByRole('button', { name: /Add event/ }))
    const dialog = screen.getByRole('dialog', { name: 'Add event' })
    await userEvent.selectOptions(
      within(dialog).getByRole('combobox', { name: /^Event/ }),
      'WEDDING',
    )
    await userEvent.type(within(dialog).getByLabelText(/Name/), 'Ramesh Patil')
    await userEvent.type(within(dialog).getByLabelText(/Mobile/), '9822013210')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    const body = create.mock.calls[0]![0]
    expect(body).toMatchObject({
      type: 'WEDDING',
      startsAt: '2026-12-20T18:00',
      inviterName: 'Ramesh Patil',
      inviterMobile: '9822013210',
      status: 'INVITED',
    })
    expect(body.title).toBeUndefined()
  })
})
