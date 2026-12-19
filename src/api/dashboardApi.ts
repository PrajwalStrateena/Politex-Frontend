import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/dashboard.py
// Every count is limited to the user's area on the server and equals the rows of the
// Grievances list its link opens.
// ---------------------------------------------------------------------------

export interface DashboardSummary {
  totalComplaints: number
  openComplaints: number
  overdueComplaints: number
  newToday: number
  resolvedThisWeek: number
  /** Not open (Resolved, Closed, Outside jurisdiction): the Grievances "Resolved" tab */
  resolvedComplaints: number
  receivedLast7Days: number
  unseenAlerts: number
  openAlerts: number
  /** India dates the counts use (YYYY-MM-DD), for the links */
  today: string
  weekStart: string
  /** Field staff: their area; null for constituency-wide users */
  areaName: string | null
  /** The ward filter the numbers were counted for, or null for every ward */
  ward?: string | null
}

export interface NeedsActionItem {
  ticketNo: string
  placeName: string | null
  placeNameMr: string | null
  wardName: string | null
  category: string
  categoryName: string
  categoryNameMr: string | null
  priority: string
  priorityName: string
  priorityLevel: number
  dueAt: string | null
  isOverdue: boolean
  status: string
  statusName: string
  assignedTo: string | null
}

export interface NeedsAction {
  /** Every matching complaint, not only the ones returned */
  total: number
  items: NeedsActionItem[]
}

/** India dates (YYYY-MM-DD), both included */
export interface DateRange {
  from: string
  to: string
}

interface RangeOut extends DateRange {
  days: number
  /** The ward filter the numbers were counted for, or null for every ward */
  ward?: string | null
}

/** Dates plus the optional ward filter */
export type DashboardFilter = DateRange & { ward?: string }

export interface WardRow {
  code: string
  name: string | null
  nameMr: string | null
  openComplaints: number
  overdueComplaints: number
  /** Received in the selected range */
  received: number
  /** Received in the period of the same length just before it */
  previousReceived: number
}

export interface WardAttention extends RangeOut {
  previous: RangeOut
  /** "area" for field staff (their own villages) */
  scope: 'constituency' | 'area'
  /** Field staff: wards in their area (1 means the block has nothing to compare) */
  placeCount: number | null
  items: WardRow[]
}

export interface TrendPoint {
  date: string
  received: number
  resolved: number
}

export interface Trend extends RangeOut {
  received: number
  resolved: number
  series: TrendPoint[]
}

export type BreakdownBy = 'category' | 'department'

export interface BreakdownRow {
  code: string
  name: string
  nameMr: string | null
  received: number
  openComplaints: number
}

export interface Breakdown extends RangeOut {
  by: BreakdownBy
  total: number
  items: BreakdownRow[]
  /** Everything after the top rows */
  other: { received: number; groups: number }
}

export interface MapWard {
  code: string
  name: string
  nameMr: string | null
  level: string
  /** Point, when known (Masters > Geography) */
  lat: number | null
  lon: number | null
  /** GeoJSON boundary, once the boundary files are loaded */
  boundary: string | null
  openComplaints: number
  overdueComplaints: number
  received: number
}

export interface WardMap extends RangeOut {
  items: MapWard[]
}

export const dashboardService = {
  summary: (ward?: string) => apiClient.get<DashboardSummary>('/dashboard/summary', { ward }),
  needsAction: (limit = 5, ward?: string) =>
    apiClient.get<NeedsAction>('/dashboard/needs-action', { limit, ward }),
  wards: (range: DashboardFilter, limit = 5) =>
    apiClient.get<WardAttention>('/dashboard/wards', { ...range, limit }),
  trend: (range: DashboardFilter) => apiClient.get<Trend>('/dashboard/trend', range),
  map: (range: DateRange) => apiClient.get<WardMap>('/dashboard/map', range),
  breakdown: (by: BreakdownBy, range: DashboardFilter, limit = 5) =>
    apiClient.get<Breakdown>('/dashboard/breakdown', { ...range, by, limit }),
}

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: ['dashboard', 'summary'] as const,
  needsAction: ['dashboard', 'needs-action'] as const,
  // The date range (and ward) is part of these keys, so changing it refetches only these blocks
  wards: (range: DashboardFilter) => ['dashboard', 'wards', range] as const,
  trend: (range: DashboardFilter) => ['dashboard', 'trend', range] as const,
  map: (range: DateRange) => ['dashboard', 'map', range] as const,
  breakdown: (by: BreakdownBy, range: DashboardFilter) =>
    ['dashboard', 'breakdown', by, range] as const,
}
