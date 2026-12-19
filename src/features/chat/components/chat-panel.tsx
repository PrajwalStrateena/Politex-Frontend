import { toast } from 'sonner'
import {
  Bot,
  Check,
  CircleAlert,
  Copy,
  Eraser,
  Languages,
  RotateCw,
  SendHorizontal,
  Sparkles,
  Square,
  UserRound,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  streamChat,
  useChatConfig,
  type ChatMessage,
  type ChatMode,
  type ReplyLanguage,
} from '@/api/chatApi'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useChatStore, type ChatTurn } from '@/store/chat-store'
import { MODE_FALLBACK, STARTERS } from '../data/starters'
import { MarkdownText } from './markdown-text'

/** Turns sent as context with each question (older ones are dropped) */
const HISTORY_LIMIT = 20

const LANGUAGES: { value: ReplyLanguage; label: string }[] = [
  { value: 'auto', label: 'Same as question' },
  { value: 'mr', label: 'मराठी' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
]

const newId = () => crypto.randomUUID()

/** AI assistant: issue analysis, narrative drafting and Q&A, streamed from Politex-Backend. */
export function ChatPanel() {
  const config = useChatConfig()
  const { turns, mode, language, addTurn, updateTurn, clear, setMode, setLanguage } = useChatStore()
  const [input, setInput] = useState('')
  const [streamingId, setStreamingId] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const inputId = useId()
  const languageId = useId()

  const modes = config.data?.modes ?? MODE_FALLBACK
  const busy = streamingId !== null
  const lastContent = turns.at(-1)?.content

  // Follow the answer as it streams in
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [turns.length, lastContent])

  // Stop a running answer when leaving the page
  useEffect(() => () => abort.current?.abort(), [])

  const ask = async (question: string, history: ChatTurn[]) => {
    const text = question.trim()
    if (!text || busy) return

    const userTurn: ChatTurn = { id: newId(), role: 'user', content: text, mode }
    const replyId = newId()
    addTurn(userTurn)
    addTurn({ id: replyId, role: 'assistant', content: '', mode })
    setInput('')
    setStreamingId(replyId)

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
            updateTurn(replyId, { content: answer })
          },
        },
      )
      updateTurn(replyId, { source: [result.provider, result.model].filter(Boolean).join(' · ') })
      if (result.redacted.length > 0) {
        toast.info(`Removed ${result.redacted.join(', ')} before sending to the AI`, {
          description: 'Citizen details never leave the office.',
        })
      }
    } catch (error) {
      if (controller.signal.aborted) {
        updateTurn(replyId, { content: answer || '_Stopped._', source: 'Stopped' })
      } else {
        updateTurn(replyId, {
          content: error instanceof Error ? error.message : 'Something went wrong.',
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
    void ask(input, turns)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  /** Ask the last question again (e.g. after an error) */
  const retry = () => {
    const lastUser = turns.findLastIndex((t) => t.role === 'user')
    if (lastUser < 0) return
    const question = turns[lastUser]!.content
    useChatStore.setState({ turns: turns.slice(0, lastUser) })
    void ask(question, turns.slice(0, lastUser))
  }

  const notReady = config.isError || (config.data && !config.data.configured)

  return (
    <section
      aria-label="AI assistant"
      className="flex h-[calc(100dvh-6.5rem)] min-h-[28rem] flex-col overflow-hidden rounded-xl border bg-card shadow-card"
    >
      {/* Header: modes + language */}
      <header className="flex flex-wrap items-center gap-2 border-b bg-muted/50 px-3 py-2">
        <fieldset className="flex flex-wrap gap-1">
          <legend className="sr-only">Assistant mode</legend>
          {modes.map((m) => (
            <label
              key={m.id}
              title={m.description}
              className={cn(
                'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/50',
                mode === m.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <input
                type="radio"
                name="chat-mode"
                value={m.id}
                checked={mode === m.id}
                onChange={() => setMode(m.id)}
                className="sr-only"
              />
              {m.label}
            </label>
          ))}
        </fieldset>
        <div className="ml-auto flex items-center gap-2">
          <label
            htmlFor={languageId}
            className="flex items-center gap-1 text-xs text-muted-foreground"
          >
            <Languages className="size-3.5" aria-hidden />
            <span className="sr-only sm:not-sr-only">Reply in</span>
          </label>
          <select
            id={languageId}
            value={language}
            onChange={(e) => setLanguage(e.target.value as ReplyLanguage)}
            className="h-7 rounded-md border bg-card px-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={clear}
            disabled={busy || turns.length === 0}
          >
            <Eraser className="size-3.5" aria-hidden />
            <span className="sr-only sm:not-sr-only">New chat</span>
          </Button>
        </div>
      </header>

      {notReady && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b bg-warning/10 px-4 py-2.5 text-xs"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
          {config.isError ? (
            <p>
              The assistant server isn’t reachable. Start <strong>Politex-Backend</strong> with{' '}
              <code className="font-mono">uvicorn app.main:app --reload --port 8080</code>.
            </p>
          ) : (
            <p>
              No language model is configured yet. Add a free Gemini or Groq API key to{' '}
              <code className="font-mono">Politex-Backend/.env</code> and restart the server.
            </p>
          )}
        </div>
      )}

      {/* Conversation */}
      <div
        role="log"
        aria-live="polite"
        aria-busy={busy}
        aria-label="Conversation"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5"
      >
        {turns.length === 0 ? (
          <EmptyState
            mode={mode}
            description={modes.find((m) => m.id === mode)?.description}
            constituency={config.data?.constituency}
            onPick={(q) => void ask(q, turns)}
            disabled={busy || Boolean(notReady)}
          />
        ) : (
          <ol className="mx-auto flex max-w-3xl flex-col gap-4">
            {turns.map((turn) => (
              <Message
                key={turn.id}
                turn={turn}
                streaming={turn.id === streamingId}
                modeLabel={modes.find((m) => m.id === turn.mode)?.label}
                onRetry={turn.error && turn.id === turns.at(-1)?.id ? retry : undefined}
              />
            ))}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form onSubmit={submit} className="border-t bg-card px-3 py-3 sm:px-5">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <label htmlFor={inputId} className="sr-only">
            Your question
          </label>
          <textarea
            id={inputId}
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={8000}
            placeholder={
              mode === 'narrative'
                ? 'What should I draft? Add the facts, audience and format…'
                : mode === 'analysis'
                  ? 'Describe the issue or question to analyse…'
                  : 'Ask about schemes, procedures or the constituency…'
            }
            className="max-h-48 min-h-10 flex-1 resize-y rounded-lg border bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/50"
          />
          {busy ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Stop"
              onClick={() => abort.current?.abort()}
            >
              <Square className="size-4" />
            </Button>
          ) : (
            <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim()}>
              <SendHorizontal className="size-4" />
            </Button>
          )}
        </div>
        <p className="mx-auto mt-1.5 max-w-3xl text-[11px] text-muted-foreground">
          Enter to send, Shift+Enter for a new line. AI can be wrong: check facts and{' '}
          <mark className="rounded bg-accent/25 px-1 text-foreground">[verify: …]</mark> items
          before publishing.
        </p>
      </form>
    </section>
  )
}

interface MessageProps {
  turn: ChatTurn
  streaming: boolean
  modeLabel?: string
  onRetry?: () => void
}

function Message({ turn, streaming, modeLabel, onRetry }: MessageProps) {
  const [copied, setCopied] = useState(false)
  const isUser = turn.role === 'user'

  const copy = async () => {
    await navigator.clipboard.writeText(turn.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <li className={cn('flex gap-2.5', isUser && 'flex-row-reverse')}>
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full',
          isUser ? 'bg-primary text-primary-foreground' : 'bg-accent/15 text-accent-foreground',
        )}
        aria-hidden
      >
        {isUser ? <UserRound className="size-3.5" /> : <Bot className="size-3.5" />}
      </span>
      <div className={cn('flex max-w-[85%] min-w-0 flex-col gap-1', isUser && 'items-end')}>
        <span className="sr-only">{isUser ? 'You' : 'Assistant'}</span>
        <div
          className={cn(
            'rounded-xl px-3.5 py-2.5 text-sm',
            isUser
              ? 'rounded-tr-sm bg-primary text-primary-foreground'
              : turn.error
                ? 'rounded-tl-sm border border-critical/30 bg-critical/5'
                : 'rounded-tl-sm border bg-background',
          )}
        >
          {isUser ? (
            <p className="break-words whitespace-pre-wrap">{turn.content}</p>
          ) : turn.content ? (
            <MarkdownText text={turn.content} />
          ) : (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Sparkles className="size-3.5 animate-pulse" aria-hidden />
              Thinking…
            </span>
          )}
          {streaming && turn.content && (
            <span
              className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-foreground/60 align-middle"
              aria-hidden
            />
          )}
        </div>
        {!isUser && !streaming && turn.content && (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            {modeLabel && <span>{modeLabel}</span>}
            {turn.source && <span>· {turn.source}</span>}
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded px-1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
              >
                <RotateCw className="size-3" aria-hidden />
                Retry
              </button>
            ) : (
              !turn.error && (
                <button
                  type="button"
                  onClick={() => void copy()}
                  className="inline-flex items-center gap-1 rounded px-1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                >
                  {copied ? (
                    <Check className="size-3" aria-hidden />
                  ) : (
                    <Copy className="size-3" aria-hidden />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )
            )}
          </div>
        )}
      </div>
    </li>
  )
}

interface EmptyStateProps {
  mode: ChatMode
  description?: string
  constituency?: string
  onPick: (question: string) => void
  disabled: boolean
}

function EmptyState({ mode, description, constituency, onPick, disabled }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-8 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <div>
        <h1 className="text-lg font-semibold tracking-tight">
          AI assistant{constituency ? ` · ${constituency}` : ''}
        </h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <ul className="grid w-full gap-2 sm:grid-cols-3">
        {STARTERS[mode]
          .map((q) =>
            q.replace(
              '{constituency}',
              (constituency ?? '').replace(/^\d+ – /, '') || 'the constituency',
            ),
          )
          .map((question) => (
            <li key={question}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(question)}
                className="h-full w-full rounded-xl border bg-background p-3 text-left text-xs break-words hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                {question}
              </button>
            </li>
          ))}
      </ul>
    </div>
  )
}
