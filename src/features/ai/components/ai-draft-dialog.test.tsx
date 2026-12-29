import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { aiKeys, aiService, type AiStatus } from '@/api/aiApi'
import { eventKeys, type PolitexEvent } from '@/api/eventsApi'
import { EventsPage } from '@/pages/events-page'
import { renderPage } from '@/test/render'
import { AiDraftDialog } from './ai-draft-dialog'

const local = (text: string) => ({ text, provider: 'Gemma (this computer)', private: true })

describe('AiDraftDialog', () => {
  it('writes on open, again in another language, and lets the text be edited', async () => {
    const run = vi
      .fn()
      .mockResolvedValueOnce(local('नमस्कार, तक्रार CMP-0001 वर काम सुरू आहे.'))
      .mockResolvedValueOnce(local('Hello, work on CMP-0001 has started.'))
    renderPage(<AiDraftDialog title="Reply" run={run} onClose={() => {}} />)

    const box = await screen.findByLabelText(/Message/)
    expect(box).toHaveValue('नमस्कार, तक्रार CMP-0001 वर काम सुरू आहे.')
    expect(run).toHaveBeenCalledWith('mr')
    expect(screen.getByText(/Written on this computer by Gemma/)).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Language'), 'en')
    await waitFor(() =>
      expect(screen.getByLabelText(/Message/)).toHaveValue('Hello, work on CMP-0001 has started.'),
    )
    expect(run).toHaveBeenLastCalledWith('en')

    await userEvent.clear(screen.getByLabelText(/Message/))
    await userEvent.type(screen.getByLabelText(/Message/), 'Edited')
    expect(screen.getByLabelText(/Message/)).toHaveValue('Edited')
  })

  it('reports an edited copy as EDITED, and a draft never used as REJECTED (P04)', async () => {
    const decide = vi.spyOn(aiService, 'decide').mockResolvedValue({ id: 5, outcome: 'EDITED' })
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
    const run = vi
      .fn()
      .mockResolvedValueOnce({ ...local('पहिला मसुदा'), suggestionId: 5 })
      .mockResolvedValueOnce({ ...local('Second draft'), suggestionId: 6 })
    const onClose = vi.fn()
    renderPage(<AiDraftDialog title="Reply" run={run} onClose={onClose} />)

    const box = await screen.findByLabelText(/Message/)
    await userEvent.type(box, ' बदल')
    await userEvent.click(screen.getByRole('button', { name: /Copy/ }))
    expect(decide).toHaveBeenCalledWith(5, 'EDITED', 'पहिला मसुदा बदल')

    await userEvent.selectOptions(screen.getByLabelText('Language'), 'en')
    await waitFor(() => expect(screen.getByLabelText(/Message/)).toHaveValue('Second draft'))
    // The footer's Close (the dialog's corner X has the same name)
    const closes = screen.getAllByRole('button', { name: 'Close' })
    await userEvent.click(closes.find((b) => b.textContent === 'Close')!)
    expect(decide).toHaveBeenCalledWith(6, 'REJECTED', undefined)
    expect(decide).toHaveBeenCalledTimes(2)
    expect(onClose).toHaveBeenCalled()
  })

  it('says why when the AI cannot answer', async () => {
    const run = vi.fn().mockRejectedValue(new Error('No AI model is set up for this.'))
    renderPage(<AiDraftDialog title="Reply" run={run} onClose={() => {}} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('No AI model is set up for this.')
    expect(screen.getByRole('button', { name: /Copy/ })).toBeDisabled()
  })
})

const event: PolitexEvent = {
  id: 7,
  type: 'WEDDING',
  typeName: 'Wedding / family function',
  typeNameMr: null,
  title: 'Wedding / family function – Ramesh Patil',
  startsAt: '2026-12-20T13:00:00Z',
  endsAt: null,
  venue: null,
  geoId: null,
  place: null,
  placeMr: null,
  status: 'ACCEPTED',
  remindMinutes: 60,
  inviterName: 'Ramesh Patil',
  inviterOrg: null,
  inviterMobile: '9822013210',
  invitedOn: null,
  notes: null,
  recordedBy: null,
  updatedAt: '2026-12-10T05:00:00Z',
}
const status = (available: boolean): AiStatus => ({
  available,
  citizenData: available,
  cloudForCitizenData: false,
  providers: available
    ? [{ name: 'Gemma (this computer)', model: 'gemma4:e4b', private: true }]
    : [],
})
const eventData = (ai: AiStatus) =>
  [
    [eventKeys.list({ from: '2026-11-30', to: '2027-01-03' }), { items: [event] }],
    [eventKeys.summary, { pending: 0, today: 0, nextWeek: 1 }],
    [aiKeys.status, ai],
  ] as [readonly unknown[], unknown][]

describe('AI on the Events page', () => {
  it('writes wishes for an event when a model is set up', async () => {
    const message = vi
      .spyOn(aiService, 'eventMessage')
      .mockResolvedValue(local('प्रिय Ramesh Patil, हार्दिक शुभेच्छा! - आमदार'))
    renderPage(<EventsPage />, { route: '/events?date=2026-12-20', data: eventData(status(true)) })
    await userEvent.click(screen.getByRole('button', { name: /Write wishes/ }))
    const dialog = screen.getByRole('dialog', { name: /Wishes/ })
    expect(within(dialog).getByText(/it is not sent to the AI/)).toBeInTheDocument()
    expect(await within(dialog).findByLabelText(/Message/)).toHaveValue(
      'प्रिय Ramesh Patil, हार्दिक शुभेच्छा! - आमदार',
    )
    expect(message).toHaveBeenCalledWith(7, 'wishes', 'mr')
  })

  it('hides the AI buttons when no model is set up', () => {
    renderPage(<EventsPage />, { route: '/events?date=2026-12-20', data: eventData(status(false)) })
    expect(screen.queryByRole('button', { name: /Write wishes/ })).not.toBeInTheDocument()
  })
})
