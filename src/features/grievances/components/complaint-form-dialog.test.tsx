import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { aiService } from '@/api/aiApi'
import { complaintsService, type ComplaintsMeta } from '@/api/complaintsApi'
import { mastersService } from '@/api/mastersApi'
import { renderPage } from '@/test/render'
import { ComplaintFormDialog } from './complaint-form-dialog'

const meta: ComplaintsMeta = {
  statuses: [],
  transitions: [],
  sources: [],
  categories: [
    {
      value: 'CAT-WATER',
      label: 'Drinking water / tanker',
      labelMr: null,
      departmentId: 'DEP-ZP-WATER',
      priorityId: 'HIGH',
    },
  ],
  consentOptions: [
    { value: 'CONSENT', label: 'Citizen read the notice and agreed' },
    { value: 'VERBAL_CONSENT', label: 'Notice read out; citizen agreed verbally' },
    { value: 'NO_PERSONAL_DATA', label: 'No personal details recorded (anonymous)' },
  ],
  notice: {
    version: '2026-12-26-draft',
    mr: 'आमदार कार्यालय आपले नाव वापरेल.',
    en: 'The MLA office will use your name.',
  },
  processors: [
    {
      name: 'Gemma (this computer)',
      purpose: 'AI help',
      location: "This office's own computer",
      dataShared: 'Complaint text with names removed',
    },
  ],
}

function setup() {
  vi.spyOn(complaintsService, 'meta').mockResolvedValue(meta)
  vi.spyOn(mastersService, 'options').mockImplementation(async (key, params) => {
    if (key === 'geography' && params?.filters?.level === 'village')
      return [{ value: 'VIL-A', label: 'Ambhore' }]
    if (key === 'department') return [{ value: 'DEP-ZP-WATER', label: 'ZP Rural Water Supply' }]
    if (key === 'priority') return [{ value: 'HIGH', label: 'High' }]
    return []
  })
  vi.spyOn(aiService, 'status').mockResolvedValue({
    available: true,
    citizenData: true,
    cloudForCitizenData: false,
    providers: [],
  })
  const create = vi
    .spyOn(complaintsService, 'create')
    .mockResolvedValue({ ticketNo: 'CMP-0001' } as never)
  renderPage(<ComplaintFormDialog onClose={() => undefined} />)
  return { create }
}

/** The form opens in a new dialog once its lists have loaded: wait for its fields, then take that dialog */
async function loadedDialog() {
  await screen.findByLabelText(/^Citizen name/, {}, { timeout: 5000 })
  return screen.getByRole('dialog', { name: 'Register a complaint' })
}

async function fillComplaint(dialog: HTMLElement) {
  await userEvent.selectOptions(within(dialog).getByLabelText(/^Category/), 'CAT-WATER')
  await userEvent.selectOptions(within(dialog).getByLabelText(/^Village or ward/), 'VIL-A')
  await userEvent.type(
    within(dialog).getByRole('textbox', { name: /^Complaint/ }),
    'Tanker has not come for ten days in our area',
  )
}

async function fillCitizen(dialog: HTMLElement) {
  await userEvent.type(within(dialog).getByLabelText(/^Citizen name/), 'Test Citizen')
  await userEvent.type(within(dialog).getByLabelText(/^Mobile/), '9876543210')
}

describe('ComplaintFormDialog', () => {
  it('has no privacy notice or consent section', async () => {
    setup()
    const dialog = await loadedDialog()
    expect(within(dialog).queryByText('आमदार कार्यालय आपले नाव वापरेल.')).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/Consent to handle/)).not.toBeInTheDocument()
    expect(within(dialog).queryByText(/Who handles the citizen/)).not.toBeInTheDocument()
  })

  it("needs the citizen's name and mobile (they go to Super Data), then saves them", async () => {
    const { create } = setup()
    const dialog = await loadedDialog()
    await fillComplaint(dialog)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Register complaint' }))
    expect(await within(dialog).findByText("Enter the citizen's name")).toBeInTheDocument()
    expect(within(dialog).getByText('Enter the mobile number')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await fillCitizen(dialog)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Register complaint' }))
    expect(create.mock.calls[0]?.[0]).toMatchObject({
      citizenName: 'Test Citizen',
      citizenMobile: '9876543210',
    })
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('consentBasis')
  })

  it('sends the AI suggestion used, so its outcome is recorded (P04)', async () => {
    const { create } = setup()
    vi.spyOn(aiService, 'suggest').mockResolvedValue({
      category: 'CAT-WATER',
      priority: 'HIGH',
      summary: 'No tanker for ten days',
      confidence: 0.82,
      suggestionId: 41,
      provider: 'Gemma',
      private: true,
    })
    const dialog = await loadedDialog()
    await fillComplaint(dialog)
    await fillCitizen(dialog)
    await userEvent.click(
      await within(dialog).findByRole('button', { name: /Suggest category and priority/ }),
    )
    expect(await within(dialog).findByText(/82% sure of the category/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Register complaint' }))
    expect(create.mock.calls[0]?.[0]).toMatchObject({ aiSuggestionId: 41 })
  })
})
