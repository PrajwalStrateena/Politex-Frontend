import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { DateRange } from '@/api/dashboardApi'

export type RangePreset = 'today' | '7d' | '30d' | 'custom'

/** Same default as the server: the last 30 days, today included */
export const DEFAULT_PRESET = '30d' as const
const PRESET_DAYS: Record<Exclude<RangePreset, 'custom'>, number> = { today: 1, '7d': 7, '30d': 30 }
const MAX_DAYS = 366

const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })

/** Today's date in India as YYYY-MM-DD */
export const indiaToday = (now = new Date()) => isoDay.format(now)

/** YYYY-MM-DD plus or minus whole days (calendar arithmetic, no time zone involved) */
export function addDays(day: string, days: number) {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1

export function presetRange(
  preset: Exclude<RangePreset, 'custom'>,
  today = indiaToday(),
): DateRange {
  return { from: addDays(today, 1 - PRESET_DAYS[preset]), to: today }
}

const valid = (d: string | null): d is string =>
  !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))

/**
 * The dashboard date filter, kept in the URL as `from` and `to` (India dates). No dates in the URL means
 * the last 30 days. It applies to the ward, trend and breakdown blocks only.
 */
export function useDateRange() {
  const [params, setParams] = useSearchParams()
  const today = indiaToday()
  const rawFrom = params.get('from')
  const rawTo = params.get('to')

  const range = useMemo<DateRange>(() => {
    if (
      valid(rawFrom) &&
      valid(rawTo) &&
      rawFrom <= rawTo &&
      daysBetween(rawFrom, rawTo) <= MAX_DAYS
    )
      return { from: rawFrom, to: rawTo }
    return presetRange(DEFAULT_PRESET, today)
  }, [rawFrom, rawTo, today])

  const preset: RangePreset =
    (['today', '7d', '30d'] as const).find((p) => {
      const r = presetRange(p, today)
      return r.from === range.from && r.to === range.to
    }) ?? 'custom'

  const write = useCallback(
    (next: DateRange | null) => {
      const query = new URLSearchParams(params)
      if (next) {
        query.set('from', next.from)
        query.set('to', next.to)
      } else {
        query.delete('from')
        query.delete('to')
      }
      setParams(query, { replace: true })
    },
    [params, setParams],
  )

  const setPreset = useCallback(
    (p: Exclude<RangePreset, 'custom'>) =>
      write(p === DEFAULT_PRESET ? null : presetRange(p, today)),
    [write, today],
  )

  /** Custom dates; an end before the start is swapped, and the length is capped at a year */
  const setCustom = useCallback(
    (from: string, to: string) => {
      if (!valid(from) || !valid(to)) return
      const [a, b] = from <= to ? [from, to] : [to, from]
      write({ from: daysBetween(a, b) > MAX_DAYS ? addDays(b, 1 - MAX_DAYS) : a, to: b })
    },
    [write],
  )

  return { range, preset, days: daysBetween(range.from, range.to), today, setPreset, setCustom }
}
