import { useQuery } from '@tanstack/react-query'
import { apiClient } from './apiClient'
import type { LocalName } from './mastersApi'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/constituency.py and dashboard.py
// ---------------------------------------------------------------------------

export interface Source {
  id: number
  title: string
  publisher: string
  url: string
  retrievedOn: string
  notes: string | null
}

export interface Representative {
  office?: 'MLA' | 'MP'
  constituency?: string
  year?: number
  name: string
  party: string
  partyName: string
  electedIn?: number
  isCurrent?: boolean
  notes: string | null
}

export interface ConstituencyFact {
  key: string
  label: string
  /** What the figure covers, e.g. "Sangamner taluka" */
  area: string
  value: number | null
  text: string | null
  unit: string | null
  year: number | null
  sourceId: number
}

export interface ConstituencyProfile {
  code: string
  acNumber: number
  name: LocalName
  district: string
  districtMr: string | null
  lokSabha: string
  state: string
  reservation: string
  mla: Representative | null
  mp: Representative | null
  areaCovered: string | null
  facts: ConstituencyFact[]
  sources: Source[]
}

export interface Candidate {
  position: number
  name: string
  party: string
  partyName: string
  votes: number
  /** % of valid votes */
  share: number | null
  isWinner: boolean
}

export type ElectionType = 'AC' | 'PC'

export interface ElectionSummary {
  id: number
  type: ElectionType
  constituencyNo: number | null
  constituency: string
  reservation: string | null
  year: number
  electors: number | null
  votesPolled: number | null
  validVotes: number | null
  turnout: number | null
  margin: number | null
  seats: number
  notes: string | null
  sourceId: number
  winners: Candidate[]
  runnerUp: Candidate | null
}

export interface ElectionDetail extends Omit<ElectionSummary, 'winners' | 'runnerUp'> {
  candidates: Candidate[]
  /** Valid votes that went to candidates the source does not itemise */
  otherVotes: number | null
  source: Source | null
}

export interface Segment {
  pc: string
  acNumber: number
  name: string
  reservation: string | null
  mla: string | null
  party: string | null
  partyName: string | null
}

export interface DashboardSummary {
  openComplaints: number
  resolvedComplaints: number
  overdueComplaints: number
  receivedLast7Days: number
  openAlerts: number
  criticalAlerts: number
  wards: {
    code: string
    name: string
    nameMr: string | null
    openComplaints: number
    overdueComplaints: number
    last7Days: number
    openAlerts: number
  }[]
  categories: {
    code: string
    name: string
    nameMr: string | null
    openComplaints: number
    totalComplaints: number
  }[]
}

// ---------------------------------------------------------------------------
// Service, cache keys, hooks
// ---------------------------------------------------------------------------

export const constituencyService = {
  profile: () => apiClient.get<ConstituencyProfile>('/constituency'),
  elections: (type?: ElectionType) => apiClient.get<ElectionSummary[]>('/elections', { type }),
  election: (id: number) => apiClient.get<ElectionDetail>(`/elections/${id}`),
  representatives: (office?: 'MLA' | 'MP') =>
    apiClient.get<Representative[]>('/representatives', { office }),
  segments: () => apiClient.get<Segment[]>('/lok-sabha/segments'),
  dashboardSummary: () => apiClient.get<DashboardSummary>('/dashboard/summary'),
}

export const constituencyKeys = {
  profile: ['constituency', 'profile'] as const,
  elections: (type?: ElectionType) => ['constituency', 'elections', type ?? 'all'] as const,
  election: (id: number) => ['constituency', 'election', id] as const,
  representatives: (office?: string) =>
    ['constituency', 'representatives', office ?? 'all'] as const,
  segments: ['constituency', 'segments'] as const,
  dashboardSummary: ['dashboard', 'summary'] as const,
}

// Election data changes once every few years; keep it for the session
const STATIC = { staleTime: Infinity }

export const useConstituency = () =>
  useQuery({ queryKey: constituencyKeys.profile, queryFn: constituencyService.profile, ...STATIC })

export const useElections = (type?: ElectionType) =>
  useQuery({
    queryKey: constituencyKeys.elections(type),
    queryFn: () => constituencyService.elections(type),
    ...STATIC,
  })

export const useElection = (id: number | undefined) =>
  useQuery({
    queryKey: constituencyKeys.election(id ?? 0),
    queryFn: () => constituencyService.election(id!),
    enabled: id !== undefined,
    ...STATIC,
  })

export const useRepresentatives = (office?: 'MLA' | 'MP') =>
  useQuery({
    queryKey: constituencyKeys.representatives(office),
    queryFn: () => constituencyService.representatives(office),
    ...STATIC,
  })

export const useLokSabhaSegments = () =>
  useQuery({
    queryKey: constituencyKeys.segments,
    queryFn: constituencyService.segments,
    ...STATIC,
  })

export const useDashboardSummary = () =>
  useQuery({
    queryKey: constituencyKeys.dashboardSummary,
    queryFn: constituencyService.dashboardSummary,
    refetchInterval: 60_000,
  })
