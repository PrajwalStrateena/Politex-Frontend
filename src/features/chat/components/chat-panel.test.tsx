import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { aiKeys, type AiStatus } from '@/api/aiApi'
import * as chatApi from '@/api/chatApi'
import { chatKeys, type ChatConfig } from '@/api/chatApi'
import { renderPage } from '@/test/render'
import { useChatStore } from '@/store/chat-store'
import { ChatPanel } from './chat-panel'
import { MarkdownText } from './markdown-text'

const config: ChatConfig = {
  configured: true,
  providers: ['Gemini'],
  constituency: '217 – Sangamner',
  modes: [
    { id: 'assistant', label: 'Assistant', description: 'Schemes and procedures.' },
    { id: 'analysis', label: 'Issue analysis', description: 'Stakeholders and risks.' },
    { id: 'narrative', label: 'Narrative & messaging', description: 'Speeches and posts.' },
  ],
}
const ai: AiStatus = {
  available: true,
  citizenData: true,
  cloudForCitizenData: true,
  providers: [{ name: 'Gemini', model: 'gemini-flash-latest', private: false }],
}
const data = [
  [chatKeys.config, config],
  [aiKeys.status, ai],
] as [readonly unknown[], unknown][]

beforeEach(() => {
  useChatStore.setState({
    conversations: [],
    activeByMode: { assistant: null, analysis: null, narrative: null },
    mode: 'assistant',
    language: 'auto',
  })
})

describe('ChatPanel', () => {
  it('welcomes with the three modes, the model in use and starter questions', () => {
    renderPage(<ChatPanel />, { data })
    expect(
      screen.getByRole('heading', { name: 'How can I help the office today?' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Gemini · cloud/)).toBeInTheDocument()
    const modes = screen.getByRole('tablist', { name: 'Assistant mode' })
    expect(within(modes).getAllByRole('tab')).toHaveLength(3)
    // The modes are chosen once, in the tab bar: the welcome screen has no second set
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(screen.getByText(/रेशन कार्डमध्ये नवीन नाव कसे जोडायचे/)).toBeInTheDocument()
  })

  it('streams an answer, keeps the chat in the history, and counts facts to verify', async () => {
    const stream = vi.spyOn(chatApi, 'streamChat').mockImplementation(async (_req, { onDelta }) => {
      onDelta('## Steps\n\n1. Apply at the tahsil office\n\n')
      onDelta('Fee: [verify: current fee]')
      return { provider: 'Gemini', model: 'gemini-flash-latest', redacted: [] }
    })
    renderPage(<ChatPanel />, { data })
    await userEvent.type(
      screen.getByLabelText('Your message'),
      'How to add a name to a ration card?{Enter}',
    )

    expect(stream).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'assistant',
        messages: [{ role: 'user', content: 'How to add a name to a ration card?' }],
      }),
      expect.anything(),
    )
    const log = screen.getByRole('log', { name: 'Conversation' })
    expect(await within(log).findByRole('heading', { name: 'Steps' })).toBeInTheDocument()
    expect(within(log).getByText('Verify: current fee')).toBeInTheDocument()
    expect(within(log).getByText('1 fact to verify before publishing')).toBeInTheDocument()
    expect(within(log).getByText('Gemini · gemini-flash-latest')).toBeInTheDocument()
    const history = screen.getAllByRole('navigation', { name: 'Conversations' })[0]!
    expect(within(history).getByText('How to add a name to a ration card?')).toBeInTheDocument()
    expect(screen.getAllByText('How to add a name to a ration card?').length).toBeGreaterThan(1)
  })

  it('writes the last answer again on request', async () => {
    const stream = vi
      .spyOn(chatApi, 'streamChat')
      .mockImplementationOnce(async (_req, { onDelta }) => {
        onDelta('First answer')
        return { provider: 'Gemini', model: 'm', redacted: [] }
      })
      .mockImplementationOnce(async (_req, { onDelta }) => {
        onDelta('Second answer')
        return { provider: 'Gemini', model: 'm', redacted: [] }
      })
    renderPage(<ChatPanel />, { data })
    await userEvent.type(screen.getByLabelText('Your message'), 'Draft a post{Enter}')
    expect(await screen.findByText('First answer')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Write again' }))
    expect(await screen.findByText('Second answer')).toBeInTheDocument()
    expect(screen.queryByText('First answer')).not.toBeInTheDocument()
    expect(stream).toHaveBeenCalledTimes(2)
  })

  it('keeps a separate chat for every tab', async () => {
    vi.spyOn(chatApi, 'streamChat').mockImplementation(async (_req, { onDelta }) => {
      onDelta('Answer')
      return { provider: 'Gemini', model: 'm', redacted: [] }
    })
    renderPage(<ChatPanel />, { data })
    await userEvent.type(screen.getByLabelText('Your message'), 'Ration card steps{Enter}')
    expect(await screen.findByText('Answer')).toBeInTheDocument()

    const tabs = screen.getByRole('tablist', { name: 'Assistant mode' })
    await userEvent.click(within(tabs).getByRole('tab', { name: /Issue analysis/ }))
    expect(screen.queryByText('Ration card steps')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Which issue should we look at?' }),
    ).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Your message'), 'Canal water{Enter}')
    await screen.findAllByText('Canal water')
    expect(useChatStore.getState().conversations.map((c) => c.mode)).toEqual([
      'analysis',
      'assistant',
    ])

    await userEvent.click(within(tabs).getByRole('tab', { name: /^Assistant/ }))
    expect(screen.getAllByText('Ration card steps').length).toBeGreaterThan(0)
    expect(screen.queryByText('Canal water')).not.toBeInTheDocument()
  })

  it('puts a ready-made report in the box to change before sending', async () => {
    const stream = vi.spyOn(chatApi, 'streamChat')
    renderPage(<ChatPanel />, { data })
    await userEvent.click(screen.getByRole('button', { name: 'Full report for one village' }))
    const box = screen.getByLabelText('Your message') as HTMLTextAreaElement
    expect(box.value).toMatch(/^Give me a full report for \[village name\]/)
    // The blank is selected, ready to type over
    expect(box.value.slice(box.selectionStart, box.selectionEnd)).toBe('[village name]')
    expect(stream).not.toHaveBeenCalled()
  })

  it('shows the YouTube video the answer is based on', async () => {
    vi.spyOn(chatApi, 'streamChat').mockImplementation(
      async (_req, { onDelta, onStatus, onVideos }) => {
        onStatus?.('Watching the video…')
        onVideos?.([
          { title: 'Rally speech', url: 'https://www.youtube.com/watch?v=9hE5-98ZeCg', read: true },
        ])
        onDelta('Counter narrative')
        return { provider: 'Gemini', model: 'm', redacted: [] }
      },
    )
    renderPage(<ChatPanel />, { data })
    await userEvent.type(
      screen.getByLabelText('Your message'),
      'Counter narrative to https://youtu.be/9hE5-98ZeCg{Enter}',
    )
    expect(await screen.findByText('Counter narrative')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Watched: Rally speech/ })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=9hE5-98ZeCg',
    )
  })

  it('deletes a conversation from the history after confirming', async () => {
    useChatStore.setState({
      conversations: [
        {
          id: 'c1',
          title: 'Canal water rotation',
          mode: 'analysis',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          turns: [{ id: 't1', role: 'user', content: 'Canal water rotation', mode: 'analysis' }],
        },
      ],
      mode: 'analysis',
      activeByMode: { assistant: null, analysis: 'c1', narrative: null },
    })
    renderPage(<ChatPanel />, { data })
    const history = screen.getAllByRole('navigation', { name: 'Conversations' })[0]!
    await userEvent.click(
      within(history).getByRole('button', { name: /Delete "Canal water rotation"/ }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(useChatStore.getState().conversations).toHaveLength(0)
  })
})

describe('MarkdownText', () => {
  it('renders tables, dividers, quotes, italics and verify chips instead of raw Markdown', () => {
    render(
      <MarkdownText
        text={[
          '| Scheme | Amount |',
          '|---|---|',
          '| Ladki Bahin | [verify: ₹1,500] |',
          '',
          '---',
          '',
          '> A quote',
          '',
          'Some *italic* text',
        ].join('\n')}
      />,
    )
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Scheme' })).toBeInTheDocument()
    expect(screen.getByText('Verify: ₹1,500')).toBeInTheDocument()
    expect(screen.getByRole('separator')).toBeInTheDocument()
    expect(screen.queryByText('---')).not.toBeInTheDocument()
    expect(screen.getByText('A quote').closest('blockquote')).not.toBeNull()
    expect(screen.getByText('italic').tagName).toBe('EM')
  })
})
