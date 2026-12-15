interface SparklineProps {
  values: number[]
  width?: number
  height?: number
}

/** Trend in a muted hue with the current period marked in the accent. */
export function Sparkline({ values, width = 96, height = 28 }: SparklineProps) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = 4
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2)
  const y = (v: number) => height - pad - ((v - min) / (max - min || 1)) * (height - pad * 2)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')
  const last = values.length - 1

  return (
    <svg width={width} height={height} aria-hidden className="shrink-0 overflow-visible">
      <path
        d={d}
        fill="none"
        stroke="var(--color-muted-foreground)"
        strokeOpacity={0.6}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx={x(last)}
        cy={y(values[last] ?? 0)}
        r={3}
        fill="var(--color-accent)"
        stroke="var(--color-card)"
        strokeWidth={2}
      />
    </svg>
  )
}
