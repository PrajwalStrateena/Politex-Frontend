import { ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Small, safe Markdown renderer for assistant replies: headings, bullet and numbered lists (one level of
 * nesting), tables, quotes, dividers, code blocks, **bold**, *italic*, `code`, links (http/https only) and
 * [verify: …] placeholders, shown as chips so unchecked facts stand out. Builds React elements; never injects
 * HTML.
 */

const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[verify:[^\]]*\]|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|(?<![\w*])\*[^*\s][^*]*\*(?![\w*])|(?<![\w_])_[^_\s][^_]*_(?![\w_]))/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null
    if (
      (part.startsWith('**') && part.endsWith('**')) ||
      (part.startsWith('__') && part.endsWith('__'))
    )
      return (
        <strong key={i} className="font-semibold text-foreground">
          {inline(part.slice(2, -2))}
        </strong>
      )
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
      return (
        <code key={i} className="rounded-md border bg-muted px-1.5 py-0.5 font-mono text-[0.85em]">
          {part.slice(1, -1)}
        </code>
      )
    if (part.startsWith('[verify:'))
      return (
        <mark
          key={i}
          title="Check this before publishing"
          className="mx-0.5 inline-flex items-baseline gap-1 rounded-md border border-accent/40 bg-accent/15 px-1.5 py-px text-[0.9em] text-foreground"
        >
          <ShieldAlert
            className="size-3 shrink-0 translate-y-0.5 text-accent-foreground"
            aria-hidden
          />
          {part.slice(1, -1).replace(/^verify:\s*/, 'Verify: ')}
        </mark>
      )
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part)
    if (link)
      return (
        <a
          key={i}
          href={link[2]}
          target="_blank"
          rel="noreferrer noopener"
          className="font-medium underline underline-offset-2 hover:text-foreground"
        >
          {link[1]}
        </a>
      )
    if (
      part.length > 2 &&
      ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_')))
    )
      return <em key={i}>{part.slice(1, -1)}</em>
    return part
  })
}

type ListItem = { text: string; children: string[] }
type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'ul' | 'ol'; items: ListItem[]; start: number }
  | { kind: 'code'; text: string; lang: string }
  | { kind: 'quote'; text: string }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'hr' }
  | { kind: 'p'; text: string }

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim())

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
    const trimmed = line.trim()
    if (trimmed.startsWith('```')) {
      flush()
      const code: string[] = []
      for (i++; i < lines.length && !lines[i]!.trim().startsWith('```'); i++) code.push(lines[i]!)
      blocks.push({ kind: 'code', text: code.join('\n'), lang: trimmed.slice(3).trim() })
      continue
    }
    // A table: a row of cells followed by a |---|---| line
    if (trimmed.startsWith('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      flush()
      const head = cells(line)
      const rows: string[][] = []
      for (i += 2; i < lines.length && lines[i]!.trim().startsWith('|'); i++)
        rows.push(cells(lines[i]!))
      i--
      blocks.push({ kind: 'table', head, rows })
      continue
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flush()
      blocks.push({ kind: 'hr' })
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed)
    const bullet = /^(\s*)[-*•]\s+(.*)$/.exec(line)
    const numbered = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      blocks.push({
        kind: 'heading',
        level: heading[1]!.length,
        text: heading[2]!.replace(/\*\*/g, ''),
      })
    } else if (trimmed.startsWith('>')) {
      flush()
      const last = blocks.at(-1)
      const text = trimmed.replace(/^>\s?/, '')
      if (last?.kind === 'quote') last.text += `\n${text}`
      else blocks.push({ kind: 'quote', text })
    } else if (bullet || numbered) {
      flush()
      const indent = (bullet?.[1] ?? numbered?.[1] ?? '').length
      const text = bullet ? bullet[2]! : numbered![3]!
      const kind = bullet ? 'ul' : 'ol'
      const last = blocks.at(-1)
      const isList = last && (last.kind === 'ul' || last.kind === 'ol')
      if (indent >= 2 && isList && last.items.length) {
        last.items.at(-1)!.children.push(text)
      } else if (isList && last.kind === kind) {
        last.items.push({ text, children: [] })
      } else {
        blocks.push({
          kind,
          items: [{ text, children: [] }],
          start: numbered ? Number(numbered[2]) : 1,
        })
      }
    } else if (trimmed === '') {
      flush()
    } else {
      paragraph.push(line)
    }
  }
  flush()
  return blocks
}

const HEADING = [
  '',
  'text-lg font-semibold',
  'text-base font-semibold',
  'text-[15px] font-semibold',
  'text-sm font-semibold',
]

export function MarkdownText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 break-words', className)}>
      {parse(text).map((block, i) => {
        switch (block.kind) {
          case 'heading': {
            const Heading = `h${Math.min(block.level + 2, 6)}` as 'h3' | 'h4' | 'h5' | 'h6'
            return (
              <Heading
                key={i}
                className={cn(
                  'tracking-tight text-foreground first:mt-0',
                  HEADING[block.level],
                  i > 0 && 'mt-2',
                )}
              >
                {inline(block.text)}
              </Heading>
            )
          }
          case 'ul':
          case 'ol': {
            const List = block.kind
            return (
              <List
                key={i}
                start={block.kind === 'ol' && block.start !== 1 ? block.start : undefined}
                className={cn(
                  'flex flex-col gap-1.5 pl-6 marker:text-muted-foreground',
                  List === 'ul' ? 'list-disc' : 'list-decimal',
                )}
              >
                {block.items.map((item, j) => (
                  <li key={j} className="pl-1">
                    {inline(item.text)}
                    {item.children.length > 0 && (
                      <ul className="mt-1.5 flex list-[circle] flex-col gap-1 pl-5 marker:text-muted-foreground">
                        {item.children.map((child, k) => (
                          <li key={k}>{inline(child)}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </List>
            )
          }
          case 'code':
            return (
              <div key={i} className="overflow-hidden rounded-lg border bg-muted/60">
                {block.lang && (
                  <div className="border-b bg-muted px-3 py-1 font-mono text-[11px] text-muted-foreground">
                    {block.lang}
                  </div>
                )}
                <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
                  {block.text}
                </pre>
              </div>
            )
          case 'quote':
            return (
              <blockquote
                key={i}
                className="border-l-2 border-accent/60 bg-muted/40 py-1.5 pr-3 pl-4 whitespace-pre-wrap text-muted-foreground italic"
              >
                {inline(block.text)}
              </blockquote>
            )
          case 'table':
            return (
              <div key={i} className="overflow-x-auto rounded-lg border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      {block.head.map((h, j) => (
                        <th key={j} className="px-3 py-2 font-medium">
                          {inline(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {block.rows.map((row, j) => (
                      <tr key={j}>
                        {block.head.map((_, k) => (
                          <td key={k} className="px-3 py-2 align-top">
                            {inline(row[k] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'hr':
            return <hr key={i} className="my-1 border-border" />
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
