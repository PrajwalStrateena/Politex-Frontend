import { MapPin, X } from 'lucide-react'
import { useId } from 'react'
import { PlaceSelect } from '@/features/grievances/components/place-select'
import { inputClass } from '@/features/masters/components/master-form-dialog'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useWardFilter } from '../hooks/use-ward-filter'

/**
 * One ward (village, prabhag or the council), kept in the URL as `ward`. Every block follows it, and every
 * number's link carries it, so the Grievances list opens on the same rows.
 */
export function WardFilter() {
  const t = useT()
  const id = useId()
  const { ward, setWard } = useWardFilter()

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor={id}
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
      >
        <MapPin className="size-3.5" aria-hidden /> {t('ward.label')}
      </label>
      <PlaceSelect
        id={id}
        value={ward ?? ''}
        onChange={(e) => setWard(e.target.value || undefined)}
        placeholder={t('ward.all')}
        title={t('ward.applies')}
        className={cn(inputClass, 'h-8 w-48 text-xs', ward && 'border-primary')}
      />
      {ward && (
        <button
          type="button"
          onClick={() => setWard(undefined)}
          aria-label={t('ward.all')}
          className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}
