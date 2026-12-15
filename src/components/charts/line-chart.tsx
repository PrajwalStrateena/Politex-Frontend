import { useState, type PointerEvent } from 'react'
import { useElementWidth } from '@/hooks/use-element-width'
import { shortDate } from '@/lib/format'

export interface LineSeries<K extends string> {
  key: K
  label: string
  /** CSS color, usually a series token: var(--color-series-1) */
  color: string
}

interface LineChartProps<K extends string, T extends { date: Date } & Record<K, number>> {
  data: T[]
  series: LineSeries<K>[]
  ariaLabel: string
  height?: number
  /** Gridline / tick step on the y-axis */
  yStep?: number
  formatValue?: (value: number) => string
  formatTick?: (value: number) => string
  /** Date in the legend and tooltip */
  formatDate?: (date: Date) => string
  /** Date on the x-axis ticks — keep it short */
  formatAxisDate?: (date: Date) => string
}

const MARGIN = { top: 12, right: 16, bottom: 24, left: 36 }

/**
 * Multi-series time line chart with a legend showing the hovered (or latest)
 * values, a crosshair and a tooltip. Sizes itself to its container width.
 */
export function LineChart<K extends string, T extends { date: Date } & Record<K, number>>({
  data,
  series,
  ariaLabel,
  height = 260,
  yStep = 5,
  formatValue = (v) => `${v.toFixed(1)}%`,
  formatTick = (v) => `${v}%`,
  formatDate = (d) => shortDate.format(d),
  formatAxisDate = (d) => shortDate.format(d),
}: LineChartProps<K, T>) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  if (data.length < 2) return null

  const innerW = Math.max(width - MARGIN.left - MARGIN.right, 0)
  const innerH = height - MARGIN.top - MARGIN.bottom
  const values = data.flatMap((d) => series.map((s) => d[s.key]))
  const yMin = Math.floor(Math.min(...values) / yStep) * yStep
  const yMax = Math.ceil(Math.max(...values) / yStep) * yStep
  const ticks = Array.from({ length: (yMax - yMin) / yStep + 1 }, (_, i) => yMin + i * yStep)

  const last = data.length - 1
  const x = (i: number) => MARGIN.left + (i / last) * innerW
  const y = (v: number) => MARGIN.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH

  const xLabelEvery = width < 480 ? 8 : 4
  const active = hover ?? last
  const point = data[active]

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    setHover(Math.min(last, Math.max(0, Math.round(ratio * last))))
  }

  return (
    <div className="flex flex-col gap-2 p-3">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
            <span className="text-muted-foreground">{s.label}</span>
            <span className="font-semibold tabular-nums">{point && formatValue(point[s.key])}</span>
          </li>
        ))}
        <li className="ml-auto text-muted-foreground tabular-nums">
          {point && formatDate(point.date)}
        </li>
      </ul>

      <div ref={ref} className="relative">
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + innerW}
                y1={y(t)}
                y2={y(t)}
                stroke={t === yMin ? 'var(--color-axis)' : 'var(--color-grid)'}
              />
              <text
                x={MARGIN.left - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[10px] tabular-nums"
              >
                {formatTick(t)}
              </text>
            </g>
          ))}

          {data.map(
            (d, i) =>
              (last - i) % xLabelEvery === 0 && (
                <text
                  key={i}
                  x={x(i)}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[10px]"
                >
                  {formatAxisDate(d.date)}
                </text>
              ),
          )}

          {hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={MARGIN.top}
              y2={MARGIN.top + innerH}
              stroke="var(--color-muted-foreground)"
              strokeOpacity={0.5}
            />
          )}

          {series.map((s) => (
            <path
              key={s.key}
              d={data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[s.key])}`).join('')}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}

          {point &&
            series.map((s) => (
              <circle
                key={s.key}
                cx={x(active)}
                cy={y(point[s.key])}
                r={4}
                fill={s.color}
                stroke="var(--color-card)"
                strokeWidth={2}
              />
            ))}

          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>

        {hover !== null && point && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-md border bg-card px-3 py-2 text-xs shadow-lg"
            style={
              x(hover) > width / 2 ? { right: width - x(hover) + 12 } : { left: x(hover) + 12 }
            }
          >
            <p className="mb-1 font-medium">{formatDate(point.date)}</p>
            {[...series]
              .sort((a, b) => point[b.key] - point[a.key])
              .map((s) => (
                <p key={s.key} className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-full" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span className="font-semibold tabular-nums">{formatValue(point[s.key])}</span>
                </p>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}
