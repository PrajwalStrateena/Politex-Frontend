import { CalendarRange } from 'lucide-react'
import { useId, useState } from 'react'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useDateRange, type RangePreset } from '../hooks/use-date-range'

const PRESETS: Exclude<RangePreset, 'custom'>[] = ['today', '7d', '30d']

/**
 * Today · 7 days · 30 days · Custom, kept in the URL (from, to). Only the ward, trend and breakdown
 * blocks follow it; the numbers and "Needs action today" always show the current state.
 */
export function DateRangeFilter() {
  const t = useT()
  const ids = { from: useId(), to: useId(), help: useId() }
  const { range, preset, today, setPreset, setCustom } = useDateRange()
  // Picking "Custom" shows the date inputs even while the dates still match a preset
  const [editing, setEditing] = useState(false)
  const custom = editing || preset === 'custom'

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <fieldset aria-describedby={ids.help} className="flex flex-wrap items-center gap-2">
        <legend className="float-left flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <CalendarRange className="size-3.5" aria-hidden /> {t('range.label')}
        </legend>
        <div className="inline-flex overflow-hidden rounded-lg border bg-card shadow-card">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={!custom && preset === p}
              onClick={() => {
                setEditing(false)
                setPreset(p)
              }}
              className={cn(
                'h-8 px-3 text-xs font-medium transition-colors not-first:border-l hover:bg-muted focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset',
                !custom && preset === p && 'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
            >
              {t(`range.${p}`)}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={custom}
            onClick={() => setEditing(true)}
            className={cn(
              'h-8 border-l px-3 text-xs font-medium transition-colors hover:bg-muted focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset',
              custom && 'bg-primary text-primary-foreground hover:bg-primary/90',
            )}
          >
            {t('range.custom')}
          </button>
        </div>
        {/* Custom dates are always editable: changing one switches to Custom */}
        <label htmlFor={ids.from} className="sr-only">
          {t('range.from')}
        </label>
        <input
          id={ids.from}
          type="date"
          value={range.from}
          max={range.to}
          onChange={(e) => setCustom(e.target.value, range.to)}
          className={cn(inputClass, 'h-8 w-auto text-xs', !custom && 'hidden')}
        />
        <label htmlFor={ids.to} className="sr-only">
          {t('range.to')}
        </label>
        <input
          id={ids.to}
          type="date"
          value={range.to}
          min={range.from}
          max={today}
          onChange={(e) => setCustom(range.from, e.target.value)}
          className={cn(inputClass, 'h-8 w-auto text-xs', !custom && 'hidden')}
        />
      </fieldset>
      <p id={ids.help} className="text-xs text-muted-foreground">
        {t('range.applies')}
      </p>
    </div>
  )
}
