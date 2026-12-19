import { useCallback, useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router'
import type { DashboardFilter, DateRange } from '@/api/dashboardApi'

/**
 * The dashboard ward filter, kept in the URL as `ward` (a ward code, the same key the Grievances list uses).
 * Empty means every ward. Unlike the dates, it applies to every block, the numbers included.
 */
export function useWardFilter() {
  const [params, setParams] = useSearchParams()
  // The ward page (/wards/:wardCode) fixes the ward; elsewhere it is the `ward` filter in the link
  const { wardCode } = useParams()
  const ward = wardCode || params.get('ward') || undefined

  const setWard = useCallback(
    (next: string | undefined) => {
      const query = new URLSearchParams(params)
      if (next) query.set('ward', next)
      else query.delete('ward')
      setParams(query, { replace: true })
    },
    [params, setParams],
  )

  return { ward, setWard }
}

/** The dates plus the ward filter; the ward is left out when off, so the query keys stay the same */
export function useFilter(dates: DateRange): DashboardFilter {
  const { ward } = useWardFilter()
  return useMemo(() => (ward ? { ...dates, ward } : dates), [dates, ward])
}

/** Adds `ward` to an app link when the filter is on */
export function withWard(to: string, ward: string | undefined) {
  if (!ward) return to
  return `${to}${to.includes('?') ? '&' : '?'}ward=${encodeURIComponent(ward)}`
}
