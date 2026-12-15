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
