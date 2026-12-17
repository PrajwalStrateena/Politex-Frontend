import type { ComponentProps } from 'react'
import { useMasterOptions } from '@/api/mastersApi'
import { inputClass } from '@/features/masters/components/master-form-dialog'

const groups = [
  { level: 'village', label: 'Villages' },
  { level: 'prabhag', label: 'Prabhags (town wards)' },
  { level: 'ulb', label: 'Municipal Council' },
] as const

/**
 * The village, prabhag or council a complaint is about. Complaints roll up to
 * their ward from here, so it is required.
 */
export function PlaceSelect({
  placeholder = 'Select village or ward…',
  ...props
}: ComponentProps<'select'> & { placeholder?: string }) {
  const village = useMasterOptions('geography', { level: 'village' })
  const prabhag = useMasterOptions('geography', { level: 'prabhag' })
  const ulb = useMasterOptions('geography', { level: 'ulb' })
  const options = { village, prabhag, ulb }
  const loading = village.isPending || prabhag.isPending || ulb.isPending

  return (
    <select
      {...props}
      disabled={props.disabled || loading}
      className={props.className ?? inputClass}
    >
      <option value="">{loading ? 'Loading places…' : placeholder}</option>
      {groups.map(({ level, label }) => {
        const rows = options[level].data ?? []
        return (
          rows.length > 0 && (
            <optgroup key={level} label={label}>
              {rows.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          )
        )
      })}
    </select>
  )
}
