import { Check, Copy, Laptop, Cloud, MessageCircle, RefreshCw, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { AI_LANGUAGES, type AiLanguage, type AiText } from '@/api/aiApi'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/form'
import { MarkdownText } from '@/features/chat/components/markdown-text'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { cn } from '@/lib/utils'

/** Where the text was written: on this computer (nothing left the office) or by a cloud model. */
export function AiSourceNote({ provider, local }: { provider: string; local: boolean }) {
  const Icon = local ? Laptop : Cloud
  return (
    <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <Icon className="size-3.5" aria-hidden />
      {local ? `Written on this computer by ${provider}` : `Written by ${provider} (cloud)`} · AI
      can make mistakes, read it before sending.
    </p>
  )
}

interface AiDraftDialogProps {
  title: string
  description?: string
  /** Writes the text; called when the dialog opens, on "Write again" and on a language change */
  run: (language: AiLanguage) => Promise<AiText>
  defaultLanguage?: AiLanguage
  /** Show the answer formatted (briefing) instead of an editable message */
  markdown?: boolean
  /** Offer "Share on WhatsApp" for messages */
  share?: boolean
  onClose: () => void
}

/**
 * Standard dialog for AI-written text: choose the language, wait, edit, copy or share on WhatsApp.
 * Nothing is sent to anyone until a person copies or shares it.
 */
export function AiDraftDialog({
  title,
  description,
  run,
  defaultLanguage = 'mr',
  markdown = false,
  share = false,
  onClose,
}: AiDraftDialogProps) {
  const id = useId()
  const [language, setLanguage] = useState<AiLanguage>(defaultLanguage)
  // One answer per language while the dialog is open; "Write again" asks for a new one
  const draft = useQuery({
    queryKey: ['ai-draft', id, language],
    queryFn: () => run(language),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const result: AiText | undefined = draft.data
  const busy = draft.isFetching
  const error = draft.error ? draft.error.message || 'AI could not answer' : null
  // Edits belong to the answer they were made on; a new answer replaces them
  const [edit, setEdit] = useState<{ at: number; text: string } | null>(null)
  const text = edit && edit.at === draft.dataUpdatedAt ? edit.text : (result?.text ?? '')
  const setText = (value: string) => setEdit({ at: draft.dataUpdatedAt, text: value })
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog
      open
      size="lg"
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
          {share && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy || !text}
              onClick={() =>
                window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
              }
            >
              <MessageCircle className="size-4" aria-hidden /> Share on WhatsApp
            </Button>
          )}
          <Button size="sm" disabled={busy || !text} onClick={() => void copy()}>
            {copied ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Copy className="size-4" aria-hidden />
            )}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor={`${id}-lang`} className="flex flex-col gap-1.5 text-xs font-medium">
            Language
            <select
              id={`${id}-lang`}
              className={cn(inputClass, 'w-36')}
              value={language}
              disabled={busy}
              onChange={(e) => {
                const next = e.target.value as AiLanguage
                setLanguage(next)
              }}
            >
              {AI_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => void draft.refetch()}>
            <RefreshCw className={cn('size-4', busy && 'animate-spin')} aria-hidden /> Write again
          </Button>
        </div>

        {busy ? (
          <output className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground">
            <Sparkles className="size-5 animate-pulse text-accent" aria-hidden />
            Writing… on this computer this can take up to a minute.
          </output>
        ) : markdown ? (
          text && (
            <div className="max-h-[50dvh] overflow-y-auto rounded-lg border bg-muted/30 p-4 text-sm">
              <MarkdownText text={text} />
            </div>
          )
        ) : (
          result && (
            <label htmlFor={`${id}-text`} className="flex flex-col gap-1.5 text-xs font-medium">
              Message (you can edit it)
              <textarea
                id={`${id}-text`}
                rows={7}
                lang={language}
                className={cn(inputClass, 'h-auto py-2 text-sm leading-relaxed')}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          )
        )}
        {result && !busy && <AiSourceNote provider={result.provider} local={result.private} />}
        <FormError>{error}</FormError>
      </div>
    </Dialog>
  )
}
