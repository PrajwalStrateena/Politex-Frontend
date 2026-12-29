import {
  Check,
  CircleAlert,
  Copy,
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Pencil,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  Sparkles,
  SquarePlay,
} from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useState, type ReactNode } from 'react'
import { Tip } from '@/components/ui/tooltip'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { ChatTurn } from '@/store/chat-store'
import { countVerify } from '../lib'
import { ExportPreview } from './export-preview'
import { MarkdownText } from './markdown-text'

const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

/** The assistant's mark: the app's graphite gradient with the amber spark */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card',
        className,
      )}
    >
      <Sparkles className="size-4" />
    </span>
  )
}

function Action({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tip label={label}>
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
      >
        {children}
      </button>
    </Tip>
  )
}

interface ChatMessageProps {
  turn: ChatTurn
  streaming: boolean
  modeLabel?: string
  /** The last answer: its actions stay visible and it can be written again */
  last: boolean
  onRegenerate?: () => void
  onRetry?: () => void
  onEdit?: () => void
  /** The question this answers: picks the list and period to export */
  question?: string
}

/** One turn: the question as a bubble on the right, the answer as a readable document on the left. */
export function ChatMessage({
  turn,
  streaming,
  modeLabel,
  last,
  onRegenerate,
  onRetry,
  onEdit,
  question = '',
}: ChatMessageProps) {
  const t = useT()

  const [copied, setCopied] = useState(false)
  // The export opens as a preview; the user downloads from there
  const [preview, setPreview] = useState<'pdf' | 'excel' | null>(null)
  const at = turn.at ? time.format(new Date(turn.at)) : null
  const copy = async () => {
    await navigator.clipboard.writeText(turn.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (turn.role === 'user') {
    return (
      <li className="group flex flex-col items-end gap-1">
        <span className="sr-only">{t('chat.youSaid')}</span>
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-foreground shadow-xs">
          <p className="break-words whitespace-pre-wrap">{turn.content}</p>
        </div>
        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          {at && <span className="mr-1 text-[11px] text-muted-foreground">{at}</span>}
          <Action label={copied ? t('chat.copied') : t('chat.copy')} onClick={() => void copy()}>
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          </Action>
          {onEdit && (
            <Action label={t('chat.editAsk')} onClick={onEdit}>
              <Pencil className="size-3.5" />
            </Action>
          )}
        </div>
      </li>
    )
  }

  const verify = countVerify(turn.content)
  return (
    <li className="group flex gap-3">
      <AssistantAvatar className="mt-0.5" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-foreground">Politex AI</span>
          {modeLabel && (
            <span className="rounded-full border px-2 py-px text-[11px] text-muted-foreground">
              {modeLabel}
            </span>
          )}
          {at && <span className="text-muted-foreground">{at}</span>}
        </div>

        {turn.error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-critical/30 bg-critical/5 px-4 py-3 text-sm"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden />
            <div className="flex flex-col gap-2">
              <p>{turn.content}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex w-fit items-center gap-1.5 rounded-md border bg-card px-2.5 py-1 text-xs font-medium hover:bg-muted"
                >
                  <RotateCw className="size-3.5" aria-hidden /> {t('chat.tryAgain')}
                </button>
              )}
            </div>
          </div>
        ) : turn.content ? (
          <div className="text-[15px] leading-7 text-foreground/90">
            <MarkdownText text={turn.content} />
            {streaming && (
              <span
                aria-hidden
                className="ml-0.5 inline-block h-4 w-[3px] animate-pulse rounded-full bg-accent align-middle"
              />
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground" role="status">
            <span className="flex gap-1" aria-hidden>
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
            {turn.status ?? t('chat.thinking')}
          </div>
        )}

        {turn.videos && turn.videos.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {turn.videos.map((v) => (
              <li key={v.url}>
                <a
                  href={v.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  title={v.read ? t('chat.videoRead') : (v.error ?? t('chat.videoNotRead'))}
                  className={cn(
                    'inline-flex max-w-sm items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] hover:bg-muted',
                    v.read ? 'text-muted-foreground' : 'border-critical/40 text-critical',
                  )}
                >
                  <SquarePlay className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">
                    {v.read ? t('chat.videoWatched') : t('chat.videoFailed')}: {v.title}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {!streaming && turn.content && !turn.error && (
          <div
            className={cn(
              'flex flex-wrap items-center gap-0.5 transition-opacity',
              last
                ? 'opacity-100'
                : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100',
            )}
          >
            <Action label={copied ? t('chat.copied') : t('chat.copy')} onClick={() => void copy()}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </Action>
            {onRegenerate && (
              <Action label={t('chat.writeAgain')} onClick={onRegenerate}>
                <RefreshCw className="size-3.5" />
              </Action>
            )}
            <Action
              label={t('chat.whatsapp')}
              onClick={() =>
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(turn.content)}`,
                  '_blank',
                  'noopener',
                )
              }
            >
              <MessageCircle className="size-3.5" />
            </Action>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="ml-1 inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:opacity-60">
                <Download className="size-3.5" aria-hidden />
                {t('chat.export')}
                <ChevronDown className="size-3" aria-hidden />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="start"
                  sideOffset={4}
                  className="z-50 min-w-44 rounded-lg border bg-card p-1 text-sm shadow-card"
                >
                  {(
                    [
                      ['pdf', FileText, t('chat.openPdf')],
                      ['excel', FileSpreadsheet, t('chat.openExcel')],
                    ] as const
                  ).map(([kind, Icon, label]) => (
                    <DropdownMenu.Item
                      key={kind}
                      onSelect={() => setPreview(kind)}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 outline-none data-[highlighted]:bg-muted"
                    >
                      <Icon className="size-4 text-muted-foreground" aria-hidden /> {label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            {verify > 0 && (
              <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] text-foreground">
                <ShieldAlert className="size-3 text-accent-foreground" aria-hidden />
                {verify === 1 ? t('chat.verifyOne') : t('chat.verifyCount', { count: verify })}
              </span>
            )}
            {turn.source && (
              <span className="ml-auto text-[11px] text-muted-foreground">{turn.source}</span>
            )}
          </div>
        )}
      </div>
      {preview && (
        <ExportPreview
          kind={preview}
          answer={turn.content}
          question={question}
          onClose={() => setPreview(null)}
        />
      )}
    </li>
  )
}
