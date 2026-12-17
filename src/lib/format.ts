export function signed(value: number, digits = 1) {
  const fixed = Math.abs(value).toFixed(digits)
  if (Number(fixed) === 0) return (0).toFixed(digits)
  return `${value > 0 ? '+' : '−'}${fixed}`
}

export function formatDelta(value: number, unit?: string) {
  const digits = Number.isInteger(value) ? 0 : 1
  return `${signed(value, digits)}${unit ? (unit === '%' ? '%' : ` ${unit}`) : ''}`
}

export const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

/** Hide all but the last 4 characters of a sensitive value: 9822013210 → ••••••3210 */
export function maskValue(value: string) {
  const compact = value.replace(/\s+/g, '')
  return compact.length <= 4 ? '••••' : `••••••${compact.slice(-4)}`
}

/** Indian digit grouping: 289934 → 2,89,934 */
export const number = new Intl.NumberFormat('en-IN')

export const percent = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${value.toFixed(2)}%`

const IST = 'Asia/Kolkata'
const dateTimeIst = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const dateIst = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** API timestamps are UTC ISO strings; show them in India time: 16 Dec 2026, 4:30 pm */
export const formatDateTime = (iso: string | null | undefined) =>
  iso ? dateTimeIst.format(new Date(iso)) : '—'

export const formatDate = (iso: string | null | undefined) =>
  iso ? dateIst.format(new Date(iso)) : '—'

/** Current India time as a datetime-local value: 2026-12-16T16:30 */
export function nowIstInput() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: IST,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

/** A UTC ISO timestamp as a datetime-local value in India time */
export function toIstInput(iso: string | null | undefined) {
  if (!iso) return ''
  const shifted = new Date(new Date(iso).getTime() + 330 * 60_000)
  return shifted.toISOString().slice(0, 16)
}

/** "in 5 h", "3 d ago" */
export function relativeTime(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return ''
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000)
  const abs = Math.abs(minutes)
  const text =
    abs < 60
      ? `${abs} min`
      : abs < 48 * 60
        ? `${Math.round(abs / 60)} h`
        : `${Math.round(abs / 1440)} d`
  return minutes >= 0 ? `in ${text}` : `${text} ago`
}

export function fileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1048576).toFixed(1)} MB`
}
