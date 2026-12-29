import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowUp,
  CircleAlert,
  Cloud,
  Download,
  History,
  Languages,
  Laptop,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Square,
  SquarePen,
} from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useAiStatus } from '@/api/aiApi'
import { streamChat, useChatConfig, type ChatMessage, type ReplyLanguage } from '@/api/chatApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Tip } from '@/components/ui/tooltip'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { activeIdOf, useChatStore, type ChatTurn } from '@/store/chat-store'
import { MODE_FALLBACK } from '../data/starters'
import { download, MODE_ICON } from '../lib'
import { ChatMessage as Message } from './chat-message'
import { ChatWelcome } from './chat-welcome'
import { ConversationList } from './conversation-list'
import { ReportPromptsMenu } from './report-prompts'

/** Turns sent as context with each question (older ones are dropped) */
const HISTORY_LIMIT = 20
const MAX_CHARS = 8000
/** Within this many pixels of the bottom, a streaming answer keeps the view scrolled down */
const STICK_PX = 120

const LANGUAGES: { value: ReplyLanguage; label: string }[] = [
  { value: 'auto', label: '' },
  { value: 'mr', label: 'मराठी' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
]

const newId = () => crypto.randomUUID()
const now = () => new Date().toISOString()

/** AI assistant: conversations on the left, the chat on the right, answers streamed from Politex-Backend. */
export function ChatPanel() {
  const config = useChatConfig()
  const ai = useAiStatus()
  const store = useChatStore()
  const { conversations, mode, language } = store
  // Every mode (tab) keeps its own chats: switching tab opens that tab's chat, never another tab's
  const activeId = activeIdOf(store)
  const modeChats = conversations.filter((c) => c.mode === mode)
  const active = modeChats.find((c) => c.id === activeId) ?? null
  const turns = active?.turns ?? []
  const [input, setInput] = useState('')
  const [streamingId, setStreamingId] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  // Wide screens: the chat list beside the chat, which can be hidden for more room
  const [showList, setShowList] = useState(true)
  const [atBottom, setAtBottomState] = useState(true)
  // Read by the scroll effect without re-running it
  const stick = useRef(true)
  const turnCount = useRef(0)
  const setAtBottom = (value: boolean) => {
    stick.current = value
    setAtBottomState(value)
  }
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const inputId = useId()
  const languageId = useId()

  const t = useT()
  // Labels in the user's language (the server sends English)
  const modes = (config.data?.modes ?? MODE_FALLBACK).map((m) => ({
    ...m,
    label: t(`chat.mode.${m.id}`),
    description: t(`chat.modeDesc.${m.id}`),
  }))
  const busy = streamingId !== null
  const lastContent = turns.at(-1)?.content
  const notReady = config.isError || (config.data && !config.data.configured)
  const model = ai.data?.providers[0]

  const scrollToEnd = (behavior: ScrollBehavior = 'auto') => {
    const el = scroller.current
    if (!el) return
    if (behavior === 'smooth' && typeof el.scrollTo === 'function') {
      el.scrollTo({ top: el.scrollHeight, behavior })
    } else {
      el.scrollTop = el.scrollHeight
    }
  }

  // Read by the effect below, which runs only when the open chat changes
  useEffect(() => {
    turnCount.current = turns.length
  })

  // Follow the answer as it streams in, unless the reader scrolled up to read something
  useEffect(() => {
    if (stick.current) scrollToEnd()
  }, [turns.length, lastContent])

  // A different conversation opens at its end; a new chat at its top, so the welcome is read from the start
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    if (turnCount.current) scrollToEnd()
    else el.scrollTop = 0
  }, [activeId, mode])

  // Stop a running answer when leaving the page
  useEffect(() => () => abort.current?.abort(), [])

  // The box grows with what is typed, up to a limit
  useLayoutEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`
  }, [input])

  const onScroll = () => {
    const el = scroller.current
    if (el) setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < STICK_PX)
  }

  const ask = async (question: string, history: ChatTurn[], conversationId: string | null) => {
    const text = question.trim()
    if (!text || busy) return

    const userTurn: ChatTurn = { id: newId(), role: 'user', content: text, mode, at: now() }
    const replyId = newId()
    const id = conversationId ?? store.start(userTurn)
    if (conversationId) store.addTurn(id, userTurn)
    store.addTurn(id, { id: replyId, role: 'assistant', content: '', mode, at: now() })
    setInput('')
    setStreamingId(replyId)
    setAtBottom(true)

    const messages: ChatMessage[] = [...history, userTurn]
      .filter((t) => !t.error && t.content)
      .slice(-HISTORY_LIMIT)
      .map(({ role, content }) => ({ role, content }))

    const controller = new AbortController()
    abort.current = controller
    let answer = ''
    try {
      const result = await streamChat(
        { mode, language, messages },
        {
          signal: controller.signal,
          onDelta: (delta) => {
            answer += delta
            store.updateTurn(id, replyId, { content: answer, status: undefined })
          },
          onStatus: () => store.updateTurn(id, replyId, { status: t('chat.watchingVideo') }),
          onVideos: (videos) => store.updateTurn(id, replyId, { videos }),
        },
      )
      store.updateTurn(id, replyId, {
        source: [result.provider, result.model].filter(Boolean).join(' · '),
        at: now(),
      })
      if (result.redacted.length > 0) {
        toast.info(t('chat.removed', { what: result.redacted.join(', ') }), {
          description: t('chat.removedNote'),
        })
      }
    } catch (error) {
      if (controller.signal.aborted) {
        store.updateTurn(id, replyId, {
          content: answer || `_${t('chat.stopped')}._`,
          source: t('chat.stopped'),
        })
      } else {
        store.updateTurn(id, replyId, {
          content: error instanceof Error ? error.message : t('chat.error'),
          error: true,
        })
      }
    } finally {
      setStreamingId(null)
      abort.current = null
      inputRef.current?.focus()
    }
  }

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    void ask(input, turns, activeId)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  /** Ask the question before this answer again: after an error, or for another version */
  const again = (answerId: string) => {
    if (!active) return
    const at = turns.findIndex((t) => t.id === answerId)
    const question = turns[at - 1]
    if (!question || question.role !== 'user') return
    store.truncate(active.id, question.id)
    void ask(question.content, turns.slice(0, at - 1), active.id)
  }

  /** Put a question back in the box to change it; the conversation continues from before it */
  const edit = (questionId: string) => {
    if (!active || busy) return
    const question = turns.find((t) => t.id === questionId)
    if (!question) return
    store.truncate(active.id, questionId)
    setInput(question.content)
    inputRef.current?.focus()
  }

  /** A report prompt goes into the box to change before sending; its first [blank] is selected to type over */
  const insertPrompt = (prompt: string) => {
    setInput(prompt)
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (!el) return
      el.focus()
      const open = prompt.indexOf('[')
      const close = prompt.indexOf(']', open)
      if (open >= 0 && close > open) el.setSelectionRange(open, close + 1)
      else el.setSelectionRange(prompt.length, prompt.length)
    })
  }

  const newChat = () => {
    store.select(null)
    setAtBottom(true)
    setInput('')
    setHistoryOpen(false)
    inputRef.current?.focus()
  }

  const exportChat = () => {
    if (!active) return
    const body = active.turns
      .filter((t) => !t.error)
      .map((x) => `**${x.role === 'user' ? t('chat.you') : 'Politex AI'}:**\n\n${x.content}`)
      .join('\n\n---\n\n')
    download(
      `${active.title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) || 'chat'}.md`,
      `# ${active.title}\n\n${body}\n`,
    )
  }

  const list = (
    <ConversationList
      conversations={modeChats}
      heading={t('chat.chatsOf', { mode: t(`chat.mode.${mode}`) })}
      activeId={activeId}
      busy={busy}
      onNew={newChat}
      onSelect={(id) => {
        store.select(id)
        setAtBottom(true)
        setHistoryOpen(false)
      }}
      onRemove={store.remove}
    />
  )

  return (
    <section
      aria-label={t('chat.region')}
      className="flex h-[calc(100dvh-7.5rem)] min-h-[30rem] overflow-hidden rounded-xl border bg-card shadow-card"
    >
      {/* Conversations */}
      {showList && (
        <aside className="hidden w-60 shrink-0 border-r bg-muted/40 lg:block">{list}</aside>
      )}
      <Dialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={t('chat.conversations')}
        size="sm"
      >
        <div className="-m-2 h-[60dvh]">{list}</div>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header: chat list toggle, one tab per mode (each keeps its own chats), reply language, download */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
          <Tip label={showList ? t('chat.hideChats') : t('chat.showChats')}>
            <Button
              variant="ghost"
              size="icon"
              className="hidden size-8 lg:inline-flex"
              aria-label={showList ? t('chat.hideChats') : t('chat.showChats')}
              aria-pressed={showList}
              onClick={() => setShowList(!showList)}
            >
              {showList ? (
                <PanelLeftClose className="size-4" />
              ) : (
                <PanelLeftOpen className="size-4" />
              )}
            </Button>
          </Tip>
          <Tip label={t('chat.chats')}>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 lg:hidden"
              aria-label={t('chat.chats')}
              onClick={() => setHistoryOpen(true)}
            >
              <History className="size-4" />
            </Button>
          </Tip>

          <div
            role="tablist"
            aria-label={t('chat.modes')}
            className="flex min-w-0 items-center gap-0.5 rounded-lg bg-muted p-1"
          >
            {modes.map((m) => {
              const Icon = MODE_ICON[m.id]
              const selected = mode === m.id
              const count = conversations.filter((c) => c.mode === m.id).length
              return (
                <Tip key={m.id} label={m.description}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={m.label}
                    disabled={busy && !selected}
                    onClick={() => {
                      store.setMode(m.id)
                      setAtBottom(true)
                    }}
                    className={cn(
                      'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                      selected
                        ? 'bg-card font-semibold text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden />
                    <span className="hidden md:inline">{m.label}</span>
                    {count > 0 && (
                      <span className="hidden text-[11px] font-normal text-muted-foreground tabular-nums xl:inline">
                        {count}
                      </span>
                    )}
                  </button>
                </Tip>
              )
            })}
          </div>

          <div className="ml-auto flex items-center gap-1">
            <label htmlFor={languageId} className="relative flex items-center">
              <span className="sr-only">{t('chat.replyIn')}</span>
              <Languages
                className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
                aria-hidden
              />
              <select
                id={languageId}
                value={language}
                onChange={(e) => store.setLanguage(e.target.value as ReplyLanguage)}
                className="h-8 rounded-md border-0 bg-transparent pr-1 pl-7 text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label || t('chat.lang.auto')}
                  </option>
                ))}
              </select>
            </label>
            <Tip label={t('chat.downloadChat')}>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={t('chat.downloadChat')}
                disabled={!active || busy}
                onClick={exportChat}
              >
                <Download className="size-4" />
              </Button>
            </Tip>
            <Tip label={t('chat.newChat')}>
              <Button
                variant="ghost"
                size="icon"
                className={cn('size-8', showList && 'lg:hidden')}
                aria-label={t('chat.newChat')}
                disabled={busy}
                onClick={newChat}
              >
                <SquarePen className="size-4" />
              </Button>
            </Tip>
          </div>
        </header>

        {notReady && (
          <div
            role="alert"
            className="flex items-start gap-2 border-b bg-warning/10 px-4 py-2.5 text-xs"
          >
            <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
            {config.isError ? <p>{t('chat.serverDown')}</p> : <p>{t('chat.noModel')}</p>}
          </div>
        )}

        {/* Conversation */}
        <div className="relative min-h-0 flex-1">
          <div
            ref={scroller}
            onScroll={onScroll}
            role="log"
            aria-live="polite"
            aria-busy={busy}
            aria-label={t('chat.conversation')}
            className="h-full overflow-y-auto px-4 py-8 sm:px-8"
          >
            {turns.length === 0 ? (
              <ChatWelcome
                mode={mode}
                info={modes.find((m) => m.id === mode) ?? MODE_FALLBACK[0]!}
                constituency={config.data?.constituency}
                disabled={busy || Boolean(notReady)}
                onPick={(q) => void ask(q, [], null)}
                onInsert={insertPrompt}
              />
            ) : (
              <ol className="mx-auto flex max-w-3xl flex-col gap-7">
                {turns.map((turn, i) => {
                  const lastAnswer = turn.role === 'assistant' && i === turns.length - 1
                  return (
                    <Message
                      key={turn.id}
                      turn={turn}
                      streaming={turn.id === streamingId}
                      modeLabel={modes.find((m) => m.id === turn.mode)?.label}
                      last={lastAnswer}
                      onRegenerate={lastAnswer && !busy ? () => again(turn.id) : undefined}
                      onRetry={turn.error && lastAnswer && !busy ? () => again(turn.id) : undefined}
                      onEdit={turn.role === 'user' && !busy ? () => edit(turn.id) : undefined}
                      question={turns[i - 1]?.role === 'user' ? turns[i - 1]!.content : ''}
                    />
                  )
                })}
              </ol>
            )}
          </div>
          {!atBottom && turns.length > 0 && (
            <button
              type="button"
              onClick={() => {
                scrollToEnd('smooth')
                setAtBottom(true)
              }}
              className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium shadow-card hover:bg-muted"
            >
              <ArrowDown className="size-3.5" aria-hidden /> {t('chat.jumpLatest')}
            </button>
          )}
        </div>

        {/* Composer */}
        <form onSubmit={submit} className="px-4 pt-2 pb-4 sm:px-6">
          <div className="mx-auto max-w-3xl">
            {busy && (
              <div className="mb-2 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full shadow-card"
                  onClick={() => abort.current?.abort()}
                >
                  <Square className="size-3 fill-current" aria-hidden /> {t('chat.stop')}
                </Button>
              </div>
            )}
            <div className="rounded-2xl border bg-background shadow-card transition-shadow focus-within:border-foreground/25 focus-within:ring-4 focus-within:ring-primary/5">
              <label htmlFor={inputId} className="sr-only">
                {t('chat.yourMessage')}
              </label>
              <textarea
                id={inputId}
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={MAX_CHARS}
                placeholder={t(`chat.placeholder.${mode}`)}
                className="block max-h-56 min-h-12 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center gap-2 px-3 pb-2.5">
                <Tip label={t('chat.privacyTip')}>
                  <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
                    {model?.private ? (
                      <Laptop className="size-3" aria-hidden />
                    ) : (
                      <Cloud className="size-3" aria-hidden />
                    )}
                    {model
                      ? `${model.name} · ${model.private ? t('chat.thisComputer') : t('chat.cloud')}`
                      : 'Politex AI'}
                    <ShieldCheck className="size-3 text-good" aria-hidden />
                  </span>
                </Tip>
                {mode === 'assistant' && (
                  <ReportPromptsMenu disabled={busy || Boolean(notReady)} onPick={insertPrompt} />
                )}
                <span
                  className={cn(
                    'ml-auto text-[11px] tabular-nums',
                    input.length > MAX_CHARS * 0.9 ? 'text-critical' : 'text-muted-foreground',
                  )}
                >
                  {input.length > 0 &&
                    `${input.length.toLocaleString('en-IN')} / ${MAX_CHARS.toLocaleString('en-IN')}`}
                </span>
                <Button
                  type="submit"
                  size="icon"
                  aria-label={t('chat.send')}
                  className="size-8 rounded-full"
                  disabled={!input.trim() || busy || Boolean(notReady)}
                >
                  <ArrowUp className="size-4" />
                </Button>
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              {t('chat.disclaimer')}
              <span className="hidden sm:inline"> · {t('chat.keys')}</span>
            </p>
          </div>
        </form>
      </div>
    </section>
  )
}
