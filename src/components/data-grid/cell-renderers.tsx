import { DateCell, MaskedCell, PriorityChip, SlaCell, StatusChip, type Priority } from './cells'

/**
 * Column `renderValue` factories, e.g.
 *   { accessorKey: 'active', header: 'Status', renderValue: statusChip((r) => r.active) }
 * Kept apart from cells.tsx so that file only exports components (Fast Refresh).
 * Masking is automatic for columns marked `sensitive: true`.
 */

export function statusChip<T>(get: (row: T) => boolean) {
  return (row: T) => <StatusChip active={get(row)} />
}

export function priorityChip<T>(get: (row: T) => Priority | null | undefined) {
  return (row: T) => {
    const priority = get(row)
    return priority ? <PriorityChip priority={priority} /> : null
  }
}

export function dateCell<T>(get: (row: T) => string | Date | null | undefined, withTime = false) {
  return (row: T) => <DateCell value={get(row)} withTime={withTime} />
}

export function slaCell<T>(get: (row: T) => { hours?: number | null; dueAt?: string | null }) {
  return (row: T) => <SlaCell {...get(row)} />
}

/** For one-off use; columns marked `sensitive: true` are masked automatically. */
export function maskedCell<T>(
  get: (row: T) => string | null | undefined,
  label: string,
  canReveal: boolean,
) {
  return (row: T) => <MaskedCell value={get(row)} label={label} canReveal={canReveal} />
}
