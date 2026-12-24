import {
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  CircleCheck,
  CircleMinus,
  Equal,
  Eye,
  EyeOff,
} from 'lucide-react'
import { useState } from 'react'
import { type LocalName, type MasterRecord } from '@/api/mastersApi'
import { geoLevelLabel } from '@/api/referenceApi'
import { StatusLabel, type StatusTone } from '@/components/ui/status-label'
import { maskValue } from '@/lib/format'
import { useTerm } from '@/lib/i18n/terms'
import { cn, readPath } from '@/lib/utils'
import type { MasterColumn } from '../types'

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const priorityStyle: Record<string, { icon: typeof ChevronUp; tone: StatusTone }> = {
  CRITICAL: { icon: ChevronsUp, tone: 'critical' },
  HIGH: { icon: ChevronUp, tone: 'warning' },
  MEDIUM: { icon: Equal, tone: 'neutral' },
  LOW: { icon: ChevronDown, tone: 'neutral' },
}

const empty = <span className="text-muted-foreground">—</span>

/** Render one column of a master record according to its type. */
export function MasterCell({ column, row }: { column: MasterColumn; row: MasterRecord }) {
  const tt = useTerm()
  const value = readPath(row, column.key)

  switch (column.type) {
    case 'localName': {
      const name = value as LocalName | undefined
      if (!name?.en) return empty
      return (
        <span className="flex min-w-0 flex-col">
          <span className="font-medium break-words">{name.en}</span>
          {name.mr && (
            <span lang="mr" className="text-[11px] break-words text-muted-foreground">
              {name.mr}
            </span>
          )}
        </span>
      )
    }
    case 'longText':
      return value ? (
        <p title={String(value)} className="line-clamp-2 max-w-md min-w-48 break-words">
          {String(value)}
        </p>
      ) : (
        empty
      )
    case 'code':
      return value ? (
        <span className="font-mono text-[11px] whitespace-nowrap">{String(value)}</span>
      ) : (
        empty
      )
    case 'status':
      return value ? (
        <StatusLabel icon={CircleCheck} tone="good" label={tt('Active')} />
      ) : (
        <StatusLabel
          icon={CircleMinus}
          tone="neutral"
          label={tt('Inactive')}
          className="text-muted-foreground"
        />
      )
    case 'priority': {
      if (!value) return empty
      const style = priorityStyle[String(value)] ?? priorityStyle.MEDIUM!
      const label = String(row.priorityName ?? value)
      return <StatusLabel icon={style.icon} tone={style.tone} label={label} />
    }
    case 'date': {
      const date = value ? new Date(String(value)) : undefined
      if (!date || Number.isNaN(date.getTime())) return empty
      return (
        <time dateTime={date.toISOString()} className="whitespace-nowrap tabular-nums">
          {dateFormat.format(date)}
        </time>
      )
    }
    case 'hours':
      return typeof value === 'number' ? (
        <span className="whitespace-nowrap tabular-nums">{formatHours(value)}</span>
      ) : (
        empty
      )
    case 'masked':
      return value ? <MaskedValue value={String(value)} label={column.header} /> : empty
    case 'tags': {
      const tags = Array.isArray(value) ? (value as string[]) : []
      if (tags.length === 0) return empty
      return (
        <span className="flex max-w-64 flex-wrap gap-1">
          {tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded border bg-muted/60 px-1.5 py-0.5 text-[10px] break-all"
            >
              {tag}
            </span>
          ))}
          {tags.length > 3 && (
            <span className="text-[10px] text-muted-foreground">+{tags.length - 3}</span>
          )}
        </span>
      )
    }
    case 'yesNo':
      return <span>{value ? 'Yes' : 'No'}</span>
    case 'number':
      return <span className="tabular-nums">{typeof value === 'number' ? value : '—'}</span>
    case 'geoLevel':
      return <span className="whitespace-nowrap">{geoLevelLabel(value)}</span>
    default:
      return value === undefined || value === null || value === '' ? (
        empty
      ) : (
        <span className="break-words">{String(value)}</span>
      )
  }
}

function formatHours(hours: number) {
  if (hours >= 48 && hours % 24 === 0) return `${hours / 24} days`
  return `${hours} h`
}

/** Sensitive value (e.g. mobile), masked until revealed */
function MaskedValue({ value, label }: { value: string; label: string }) {
  const [revealed, setRevealed] = useState(false)

  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span
        className={cn(
          'font-mono tabular-nums',
          !revealed && 'tracking-wider text-muted-foreground',
        )}
      >
        {revealed ? value : maskValue(value)}
      </span>
      <button
        type="button"
        aria-pressed={revealed}
        aria-label={`${revealed ? 'Hide' : 'Reveal'} ${label.toLowerCase()}`}
        onClick={() => setRevealed((r) => !r)}
        className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
      >
        {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      </button>
    </span>
  )
}
