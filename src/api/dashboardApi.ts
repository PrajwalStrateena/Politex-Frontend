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

export const dashboardService = {
  summary: () => apiClient.get<DashboardSummary>('/dashboard/summary'),
  needsAction: (limit = 5) => apiClient.get<NeedsAction>('/dashboard/needs-action', { limit }),
}

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: ['dashboard', 'summary'] as const,
  needsAction: ['dashboard', 'needs-action'] as const,
}
