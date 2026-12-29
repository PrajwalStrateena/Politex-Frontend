import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/reports.py
// ---------------------------------------------------------------------------

export type PeopleKind = 'resolved' | 'received' | 'open' | 'overdue' | 'work' | 'superdata'

export interface PeopleParams {
  kind: PeopleKind
  /** YYYY-MM-DD, India dates */
  from?: string
  to?: string
  /** Village, ward or tehsil code: everyone inside it */
  place?: string
}

export interface PeopleReport {
  title: string
  columns: { key: string; label: string }[]
  rows: Record<string, string | null>[]
  /** False: this role sees masked numbers (******1234) */
  fullNumbers: boolean
  /** More than the 5,000 rows returned */
  truncated: boolean
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

/** The people behind the assistant's counts, straight from the database (never through the AI) */
export const reportsService = {
  people: (params: PeopleParams) => apiClient.get<PeopleReport>('/reports/people', clean(params)),
}
