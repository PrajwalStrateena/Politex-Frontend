import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/voter_roll.py
// ---------------------------------------------------------------------------

export interface RollPart {
  part: number
  electors: number
  male: number
  female: number
  third: number
  avgAge: number | null
  sections: number
  firstSection: string | null
  batchId: number
  loadedAt: string
}

export interface RollSummary {
  acNumber: number
  electors: number
  partCount: number
  male: number | null
  female: number | null
  third: number | null
  noEpic: number | null
  lastLoaded: string | null
  ageBands: { band: string; count: number }[]
  parts: RollPart[]
}

export interface Elector {
  part: number
  serial: number
  epic: string | null
  name: string
  relation: 'FATHER' | 'HUSBAND' | 'MOTHER' | 'OTHER' | null
  relativeName: string | null
  house: string | null
  age: number | null
  gender: 'M' | 'F' | 'T' | null
  section: string | null
}

export interface ElectorParams {
  page: number
  pageSize: number
  part?: number
  search?: string
  gender?: string
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const voterRollService = {
  summary: () => apiClient.get<RollSummary>('/voter-roll/summary'),
  electors: (params: ElectorParams) =>
    apiClient.get<Paginated<Elector>>('/voter-roll/electors', clean(params)),
}

export const useRollSummary = () =>
  useQuery({ queryKey: ['voter-roll', 'summary'], queryFn: voterRollService.summary })

export const useElectors = (params: ElectorParams, enabled = true) =>
  useQuery({
    queryKey: ['voter-roll', 'electors', params],
    queryFn: () => voterRollService.electors(params),
    placeholderData: keepPreviousData,
    enabled,
  })

// ---------------------------------------------------------------------------
// Voter map
// ---------------------------------------------------------------------------

interface Counts {
  electors: number
  male: number
  female: number
  third: number
}

export interface MapPlace extends Counts {
  code: string
  name: string
  nameMr: string | null
  level: 'village' | 'ulb'
  tehsil: string | null
  lat: number | null
  lon: number | null
  boundary: string | null
  parts: number
  partNumbers: number[]
  /** In the constituency: on the Collector's list of its villages */
  inside: boolean
  /** Revenue circle (mahsul mandal) code; null outside the constituency */
  circle: string | null
  /** Polling station parts of the village on the Collector's map */
  partFrom: number | null
  partTo: number | null
  /** Other villages served by the same polling stations (their electors are counted for each) */
  sharedWith: string[]
}

export interface RevenueCircle {
  code: string
  name: string
  nameMr: string | null
  /** As on the Collector's map */
  colour: string
  /** Outline of the circle (GeoJSON): the outer edge of its villages */
  boundary: string | null
}

export interface UnlinkedPart extends Counts {
  part: number
  sections: string[]
  /** Village whose name appears in the part's section names */
  guess: string | null
}

export interface VoterMap {
  acNumber: number
  /** The constituency and its outline (GeoJSON), when loaded */
  constituency: { code: string; name: string; boundary: string | null } | null
  circles: RevenueCircle[]
  electors: number
  items: MapPlace[]
  unlinked: UnlinkedPart[]
}

export const voterMapService = {
  map: () => apiClient.get<VoterMap>('/voter-roll/map'),
  link: (part: number, geoCode: string | null) =>
    apiClient.put<{ part: number; geoCode: string | null }>(`/voter-roll/parts/${part}/village`, {
      geoCode,
    }),
}

export const useVoterMap = (enabled = true) =>
  useQuery({ queryKey: ['voter-roll', 'map'], queryFn: voterMapService.map, enabled })

export function useLinkPart() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ part, geoCode }: { part: number; geoCode: string | null }) =>
      voterMapService.link(part, geoCode),
    onSuccess: () => client.invalidateQueries({ queryKey: ['voter-roll', 'map'] }),
  })
}
