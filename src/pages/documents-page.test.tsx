import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  documentKeys,
  documentsService,
  type DocConfig,
  type DocDetail,
  type DocRecords,
} from '@/api/documentsApi'
import { DocumentView } from '@/features/documents/components/document-view'
import { makeUser, renderPage } from '@/test/render'
import { DocumentsPage } from './documents-page'

const config: DocConfig = {
  types: [
    {
      code: 'VOTER_ROLL',
      name: 'Voter roll (part)',
      personal: true,
      provider: 'Gemma (this computer)',
      private: true,
      available: true,
    },
    {
      code: 'FORM20',
      name: 'Form 20 (booth-wise result)',
      personal: false,
      provider: 'Gemini',
      private: false,
      available: true,
    },
  ],
  elections: [{ id: 1, type: 'AC', year: 2024, name: 'Sangamner' }],
  maxPages: 400,
  maxMb: 60,
  priceInUsdPerM: 1.5,
  priceOutUsdPerM: 7.5,
  usdToInr: 90,
  cloudForPersonal: false,
}

const doc = (overrides: Partial<DocDetail> = {}): DocDetail => ({
  id: 5,
  fileName: 'form20.pdf',
  docType: 'FORM20',
  pageCount: 2,
  status: 'READ',
  electionId: 1,
  doubleCheck: false,
  tokensIn: 4000,
  tokensOut: 6000,
  costInr: 4.6,
  savedRows: null,
  error: null,
  summary: {
    records: 2,
    toCheck: 1,
    pagesFailed: 0,
    pagesPending: 0,
    statusCounts: { OK: 1, CHECK: 1 },
    checks: [
      {
        name: 'Candidate totals match the declared result',
        ok: true,
        detail: '2 of 2 candidate columns add up exactly',
      },
    ],
    candidates: ['अमोल खताळ-पाटील', 'बाळासाहेब थोरात'],
    columnTotals: [112386, 101826],
    mapping: [
      {
        column: 0,
        votes: 112386,
        position: 1,
        resultName: 'Amol Khatal-Patil',
        resultVotes: 112386,
      },
      {
        column: 1,
        votes: 101826,
        position: 2,
        resultName: 'Balasaheb Thorat',
        resultVotes: 101826,
      },
    ],
  },
  createdAt: '2026-12-21T05:00:00Z',
  finishedAt: '2026-12-21T05:03:00Z',
  savedAt: null,
  uploadedByName: 'Test MLA',
  reading: false,
  statusCounts: { OK: 1, CHECK: 1 },
  toCheck: 1,
  electionCandidates: [
    { position: 1, name: 'Amol Khatal-Patil', votes: 112386 },
    { position: 2, name: 'Balasaheb Thorat', votes: 101826 },
  ],
  pages: [
    {
      pageNo: 1,
      route: 'IMAGE',
      status: 'DONE',
      kind: 'DATA',
      provider: 'Gemini',
      tries: 1,
      error: null,
    },
    {
      pageNo: 2,
      route: 'IMAGE',
      status: 'DONE',
      kind: 'DATA',
      provider: 'Gemini',
      tries: 1,
      error: null,
    },
  ],
  routes: { IMAGE: 2 },
  pagesDone: 2,
  pagesFailed: 0,
  estimate: {
    calls: 2,
    tokensIn: 3600,
    tokensOut: 5000,
    costInr: 3.9,
    provider: 'Gemini',
    private: false,
  },
  ...overrides,
})

const flagged: DocRecords = {
  docType: 'FORM20',
  total: 1,
  page: 0,
  pageSize: 50,
  rows: [
    {
      id: 77,
      pageNo: 2,
      seq: 4,
      status: 'CHECK',
      problems: ['Candidate votes add up to 589, the sheet says 599 valid'],
      data: {
        kind: 'booth',
        serial: 6,
        boothNo: '6',
        votes: [300, 289],
        columns: 2,
        totalValid: 599,
        rejected: 0,
        nota: 1,
        total: 600,
        tendered: 0,
      },
    },
  ],
}

const recordsKey = (show: 'check' | 'all') => [
  ...documentKeys.records(5),
  { show, page: 0, pageSize: 50 },
]

describe('DocumentsPage', () => {
  it('is hidden from roles without documents.read, and asks nothing of the server', () => {
    const load = vi.spyOn(documentsService, 'config')
    renderPage(<DocumentsPage />, {
      user: makeUser({ role: 'VIEWER', permissions: ['grievances.view'] }),
    })
    expect(screen.getByText(/does not allow reading documents/i)).toBeInTheDocument()
    expect(load).not.toHaveBeenCalled()
  })

  it('warns that a personal document is read only on this computer, before anything is sent', async () => {
    renderPage(<DocumentsPage />, {
      data: [
        [documentKeys.config, config],
        [documentKeys.list, []],
      ],
    })
    expect(screen.getByText('Read by Gemini (cloud)')).toBeInTheDocument()
    expect(screen.queryByText(/read only by the model on this computer/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: /Voter roll/ }))
    expect(screen.getByText(/read only by the model on this computer/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Upload and see the cost/ })).toBeDisabled()
    expect(
      screen.getByText(/Nothing is sent to an AI model until you press Read/),
    ).toBeInTheDocument()
  })
})

describe('DocumentView', () => {
  it('shows the checks and the candidate matches, and blocks saving while a record needs checking', () => {
    renderPage(<DocumentView id={5} />, {
      data: [
        [documentKeys.config, config],
        [documentKeys.detail(5), doc()],
        [recordsKey('check'), flagged],
      ],
    })
    expect(screen.getByText('Candidate totals match the declared result')).toBeInTheDocument()
    expect(screen.getAllByText(/✓ matches/)).toHaveLength(2)
    expect(screen.getByText(/the sheet says 599 valid/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Save( to the Voter roll)?$/ })).toBeDisabled()
    expect(screen.getByText(/1 records still need checking/)).toBeInTheDocument()
  })

  it('accepts a flagged record as it was read', async () => {
    const edit = vi
      .spyOn(documentsService, 'editRecord')
      .mockResolvedValue({ ...flagged.rows[0]!, status: 'OK' })
    renderPage(<DocumentView id={5} />, {
      data: [
        [documentKeys.config, config],
        [documentKeys.detail(5), doc()],
        [recordsKey('check'), flagged],
      ],
    })
    const row = screen.getByText(/the sheet says 599 valid/).closest('tr')!
    await userEvent.click(within(row).getByRole('button', { name: 'Accept' }))
    expect(edit).toHaveBeenCalledWith(5, 77, { status: 'OK', data: undefined })
  })

  it('asks for confirmation before saving when a check on the whole document failed', async () => {
    const save = vi
      .spyOn(documentsService, 'save')
      .mockResolvedValue(doc({ status: 'SAVED', savedRows: 59 }))
    const failing = doc({
      docType: 'VOTER_ROLL',
      electionId: null,
      toCheck: 0,
      statusCounts: { OK: 59 },
      summary: {
        records: 59,
        toCheck: 0,
        pagesFailed: 0,
        pagesPending: 0,
        statusCounts: { OK: 59 },
        partNo: 99,
        checks: [{ name: 'Serial numbers run without gaps', ok: false, detail: 'missing: 17' }],
      },
    })
    renderPage(<DocumentView id={5} />, {
      data: [
        [documentKeys.config, config],
        [documentKeys.detail(5), failing],
        [recordsKey('all'), { docType: 'VOTER_ROLL', total: 0, page: 0, pageSize: 50, rows: [] }],
      ],
    })
    const saveButton = screen.getByRole('button', { name: /^Save( to the Voter roll)?$/ })
    expect(saveButton).toBeDisabled()
    expect(screen.getByText(/Read as 99: check it against the PDF/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: /looked into the failed checks/ }))
    // The part number must be typed: a misread one would replace another part of the roll
    expect(saveButton).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/Part number/), '99')
    await userEvent.click(saveButton)
    expect(save).toHaveBeenCalledWith(5, { acceptFailedChecks: true, partNo: 99 })
  })
})

describe('DocumentView: a voter roll part', () => {
  const roll = doc({
    fileName: 'roll-part-1.pdf',
    docType: 'VOTER_ROLL',
    electionId: null,
    toCheck: 10,
    statusCounts: { OK: 657, CHECK: 10 },
    summary: {
      records: 667,
      toCheck: 10,
      pagesFailed: 0,
      pagesPending: 0,
      statusCounts: { OK: 657, CHECK: 10 },
      checks: [
        {
          name: 'Voters match the total printed on the roll',
          ok: true,
          detail: 'printed 667, read 667',
        },
      ],
      partNo: 1,
      joined: 69,
      sections: [
        { name: '1-गावठाण ग्रामपंचायत जवळ देवकौठे', voters: 644 },
        { name: '2-देवकौठे गावठाण ग्रामपंचायत जवळ', voters: 23 },
      ],
    },
  })
  const records: DocRecords = { docType: 'VOTER_ROLL', total: 0, page: 0, pageSize: 50, rows: [] }
  const data = [
    [documentKeys.config, config],
    [documentKeys.detail(5), roll],
    [recordsKey('check'), records],
  ] as [readonly unknown[], unknown][]

  it('says how many split boxes were joined and how the voters fall into sections', () => {
    renderPage(<DocumentView id={5} />, { data })
    expect(screen.getByText(/69 voters whose box was cut in two/)).toBeInTheDocument()
    expect(screen.getByText('1-गावठाण ग्रामपंचायत जवळ देवकौठे')).toBeInTheDocument()
    expect(screen.getByText('644 voters')).toBeInTheDocument()
  })

  it('accepts every record still to check in one go, after confirming', async () => {
    const acceptAll = vi
      .spyOn(documentsService, 'acceptAll')
      .mockResolvedValue({ ...roll, toCheck: 0, accepted: 10, left: 0 })
    renderPage(<DocumentView id={5} />, { data })
    await userEvent.click(screen.getByRole('button', { name: /Accept all as read/ }))
    const dialog = screen.getByRole('dialog', { name: /Accept all 10 records as read/ })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Accept all' }))
    expect(acceptAll).toHaveBeenCalledWith(5, expect.anything())
  })

  it('fills in the part number read from the PDF on request', async () => {
    renderPage(<DocumentView id={5} />, { data })
    await userEvent.click(screen.getByRole('button', { name: 'Use 1' }))
    expect(screen.getByLabelText(/Part number, as printed/)).toHaveValue('1')
  })

  it('fills in the part number when every page agrees, and saves to the Voter roll', async () => {
    const ready = {
      ...roll,
      toCheck: 0,
      statusCounts: { OK: 667 },
      summary: {
        ...roll.summary!,
        toCheck: 0,
        checks: [
          {
            name: 'Part number read the same on every page',
            ok: true,
            detail: 'read as 1 (26 pages)',
          },
        ],
      },
    }
    const save = vi
      .spyOn(documentsService, 'save')
      .mockResolvedValue({ ...ready, status: 'SAVED', savedRows: 667 })
    renderPage(<DocumentView id={5} />, {
      data: [
        [documentKeys.config, config],
        [documentKeys.detail(5), ready],
        [recordsKey('all'), records],
      ],
    })
    expect(screen.getByLabelText(/Part number, as printed/)).toHaveValue('1')
    await userEvent.click(screen.getByRole('button', { name: /Save to the Voter roll/ }))
    expect(save).toHaveBeenCalledWith(5, expect.objectContaining({ partNo: 1 }))
  })
})
