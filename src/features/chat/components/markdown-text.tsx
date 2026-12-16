import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Small, safe Markdown renderer for assistant replies: headings, bullet and
 * numbered lists, code blocks, **bold**, `code`, and [verify: …] placeholders
 * (highlighted so unchecked facts stand out). Builds React elements; never
 * injects HTML.
 */

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[verify:[^\]]*\])/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
      return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
      return (
        <code key={i} className="rounded bg-muted px-1 font-mono text-[0.85em]">
          {part.slice(1, -1)}
        </code>
      )
    if (part.startsWith('[verify:'))
      return (
        <mark
          key={i}
          className="rounded bg-accent/25 px-1 text-foreground"
          title="Check this before publishing"
        >
          {part}
        </mark>
      )
    return part
  })
}

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'code'; text: string }
  | { kind: 'p'; text: string }

function parse(markdown: string): Block[] {
  const blocks: Block[] = []
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let paragraph: string[] = []
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: 'p', text: paragraph.join('\n') })
    paragraph = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (line.trim().startsWith('```')) {
      flush()
      const code: string[] = []
      for (i++; i < lines.length && !lines[i]!.trim().startsWith('```'); i++) code.push(lines[i]!)
      blocks.push({ kind: 'code', text: code.join('\n') })
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line)
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      blocks.push({ kind: 'heading', level: heading[1]!.length, text: heading[2]! })
    } else if (bullet || numbered) {
      flush()
      const kind = bullet ? 'ul' : 'ol'
      const last = blocks.at(-1)
      const item = (bullet ?? numbered)![1]!
      if (last && last.kind === kind) last.items.push(item)
      else blocks.push({ kind, items: [item] })
    } else if (line.trim() === '') {
      flush()
    } else {
      paragraph.push(line)
    }
  }
  flush()
  return blocks
}

export function MarkdownText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2 break-words', className)}>
      {parse(text).map((block, i) => {
        switch (block.kind) {
          case 'heading':
            return (
              <p
                key={i}
                className={cn('font-semibold', block.level <= 2 ? 'mt-1 text-sm' : 'text-[13px]')}
              >
                {inline(block.text)}
              </p>
            )
          case 'ul':
          case 'ol': {
            const List = block.kind
            return (
              <List
                key={i}
                className={cn(
                  'flex flex-col gap-1 pl-5',
                  List === 'ul' ? 'list-disc' : 'list-decimal',
                )}
              >
                {block.items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </List>
            )
          }
          case 'code':
            return (
              <pre key={i} className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs">
                {block.text}
              </pre>
            )
          default:
            return (
              <p key={i} className="whitespace-pre-wrap">
                {inline(block.text)}
              </p>
            )
        }
      })}
    </div>
  )
}
