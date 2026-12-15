/**
 * MUI's colour helpers (alpha, darken, lighten — used heavily by Material React
 * Table) only understand hex/rgb/hsl. Our tokens are oklch, so the MUI theme
 * bridge converts token values to `rgb()` with this.
 */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** Linear-light sRGB channel → gamma-encoded 0–255 */
function encode(channel: number) {
  const c = clamp01(channel)
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
  return Math.round(clamp01(v) * 255)
}

function parseNumber(raw: string, percentScale = 1) {
  return raw.endsWith('%') ? (parseFloat(raw) / 100) * percentScale : parseFloat(raw)
}

/** oklch(L C H [/ A]) → [r, g, b, a] (0–255, alpha 0–1) */
export function oklchToRgb(value: string): [number, number, number, number] | undefined {
  const match = /^oklch\(\s*([^)]+)\)$/i.exec(value.trim())
  if (!match?.[1]) return undefined
  const [channels, alphaPart] = match[1].split('/').map((s) => s.trim())
  const parts = (channels ?? '').split(/\s+/)
  if (parts.length !== 3) return undefined

  const l = parseNumber(parts[0]!)
  const c = parseNumber(parts[1]!, 0.4)
  const h = (parseFloat(parts[2]!) * Math.PI) / 180
  if ([l, c, h].some(Number.isNaN)) return undefined

  const a = c * Math.cos(h)
  const b = c * Math.sin(h)

  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3

  const alpha = alphaPart ? clamp01(parseNumber(alphaPart)) : 1
  return [
    encode(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    encode(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    encode(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
    alpha,
  ]
}

/** Any token value (oklch, hex, rgb) → a colour string MUI can manipulate, or undefined. */
export function toMuiColor(value: string): string | undefined {
  const v = value.trim()
  if (!v) return undefined
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) || /^rgba?\(/i.test(v)) return v
  const rgb = oklchToRgb(v)
  if (!rgb) return undefined
  const [r, g, b, a] = rgb
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`
}
