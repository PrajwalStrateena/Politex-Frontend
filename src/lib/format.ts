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
