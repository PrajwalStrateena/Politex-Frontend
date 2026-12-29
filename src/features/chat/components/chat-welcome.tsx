import { ArrowUpRight, ChartColumnBig } from 'lucide-react'
import type { ChatMode } from '@/api/chatApi'
import { useLanguage, useT } from '@/lib/i18n'
import { REPORT_PROMPTS } from '../data/report-prompts'
import { STARTERS } from '../data/starters'
import { MODE_ICON } from '../lib'

interface ChatWelcomeProps {
  mode: ChatMode
  /** The current tab's label and description */
  info: { label: string; description: string }
  constituency?: string
  disabled: boolean
  /** Sends a starter question */
  onPick: (question: string) => void
  /** Puts a report prompt in the message box to change before sending */
  onInsert: (prompt: string) => void
}

/** The empty conversation of a tab: what this tab does, questions to start with and, on the Assistant tab,
 * ready-made reports. The tab itself is chosen in the tab bar above, not here. */
export function ChatWelcome({
  mode,
  info,
  constituency,
  disabled,
  onPick,
  onInsert,
}: ChatWelcomeProps) {
  const t = useT()
  const { language } = useLanguage()
  const place = (constituency ?? '').replace(/^\d+ – /, '') || 'the constituency'
  const Icon = MODE_ICON[mode]
  // The first report of each group, so the welcome stays short; the rest are under "Reports" by the box
  const reports = REPORT_PROMPTS[language].map((g) => g.items[0]!)
  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center gap-8 pb-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-linear-to-br from-hero-from to-hero-to text-accent shadow-card">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t(`chat.headline.${mode}`)}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{info.description}</p>
        </div>
      </div>

      <div className="w-full">
        <p className="mb-2.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          {t('chat.tryAsking')}
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {STARTERS[language][mode]
            .map((q) => q.replace('{constituency}', place))
            .map((question) => (
              <li key={question}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onPick(question)}
                  className="group flex h-full w-full items-start justify-between gap-3 rounded-xl border bg-card px-3.5 py-3 text-left text-[13px] leading-relaxed break-words transition-colors hover:border-primary/30 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{question}</span>
                  <ArrowUpRight
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
        </ul>
      </div>

      {mode === 'assistant' && (
        <div className="w-full">
          <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            <ChartColumnBig className="size-3.5" aria-hidden /> {t('chat.readyReports')}
          </p>
          <ul className="flex flex-wrap gap-2">
            {reports.map((r) => (
              <li key={r.label}>
                <button
                  type="button"
                  disabled={disabled}
                  title={r.prompt}
                  onClick={() => onInsert(r.prompt)}
                  className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary/30 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
