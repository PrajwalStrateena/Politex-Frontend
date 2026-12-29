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
  /** One row per section of each part (the village area printed on the roll's pages), in serial order */
  sections: RollSection[]
}

export interface RollSection {
  part: number
  /** As printed, e.g. "1-गावठाण ग्रामपंचायत जवळ देवकौठे"; empty when none was read */
  section: string
  electors: number
  male: number
  female: number
  firstSerial: number
  lastSerial: number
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
  section?: string
  /** 18-25, 26-35, 36-45, 46-60, 61+ */
  ageBand?: string
  search?: string
  gender?: string
  /** A tehsil, ZP gat, PS gan, village, Municipal Council or prabhag code, or RURAL / URBAN: the electors of its
   * parts */
  place?: string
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

// ---------------------------------------------------------------------------
// Local bodies: Zilla Parishad gat, Panchayat Samiti gan, Nagar Parishad prabhag
// ---------------------------------------------------------------------------

interface BodyCounts {
  electors: number
  male: number
  female: number
  /** Parts of the roll inside it, each once */
  partNumbers: number[]
}

export interface LocalVillage extends BodyCounts {
  code: string
  name: string
  nameMr: string | null
  /** Parts this village shares with other villages: counted in each */
  sharedParts: number[]
}

export interface PsGan extends BodyCounts {
  code: string
  name: string
  nameMr: string | null
  villages: LocalVillage[]
}

export interface ZpGat extends BodyCounts {
  code: string
  name: string
  nameMr: string | null
  gans: PsGan[]
}

/** A tehsil: its Panchayat Samiti, the ZP gats inside it */
export interface PanchayatSamiti extends BodyCounts {
  code: string
  name: string
  nameMr: string | null
  villageCount: number
  gats: ZpGat[]
  /** Villages not in a gan yet */
  unassigned: LocalVillage[]
}

export interface Prabhag extends BodyCounts {
  code: string
  name: string
  nameMr: string | null
}

export interface NagarParishad extends BodyCounts {
  code: string
  name: string
  nameMr: string | null
  partFrom: number | null
  partTo: number | null
  prabhags: Prabhag[]
  unassignedParts: { part: number; electors: number }[]
}

export interface LocalBodies {
  acNumber: number
  electors: number
  /** Voters of villages: Zilla Parishad and Panchayat Samiti elections */
  rural: BodyCounts
  /** Voters of the towns: Nagar Parishad elections */
  urban: BodyCounts
  panchayatSamitis: PanchayatSamiti[]
  nagarParishads: NagarParishad[]
  /** Parts not linked to any village (link them on the Voter map) */
  unlinkedParts: { part: number; electors: number }[]
}

export type LocalBodyLevel = 'zp_group' | 'ps_gan' | 'prabhag'

export const localBodyService = {
  tree: () => apiClient.get<LocalBodies>('/voter-roll/local-bodies'),
  add: (body: { level: LocalBodyLevel; name: string; nameMr?: string; parent: string }) =>
    apiClient.post<{ code: string }>('/voter-roll/local-bodies', body),
  rename: (code: string, body: { name: string; nameMr?: string | null }) =>
    apiClient.patch<{ code: string }>(`/voter-roll/local-bodies/${code}`, body),
  remove: (code: string) => apiClient.delete<void>(`/voter-roll/local-bodies/${code}`),
  setGan: (village: string, ganCode: string | null) =>
    apiClient.put(`/voter-roll/villages/${village}/gan`, { ganCode }),
  setPrabhag: (part: number, prabhagCode: string | null) =>
    apiClient.put(`/voter-roll/parts/${part}/prabhag`, { prabhagCode }),
  template: () => apiClient.get<string>('/voter-roll/local-bodies/template'),
  importCsv: (csv: string) =>
    apiClient.post<{ added: number; found: number; villages: number; parts: number }>(
      '/voter-roll/local-bodies/import',
      { csv },
    ),
}

export const useLocalBodies = (enabled = true) =>
  useQuery({ queryKey: ['voter-roll', 'local-bodies'], queryFn: localBodyService.tree, enabled })

/** Any change to gats, gans or prabhags: the tree and the electors filtered by them are reloaded */
export function useLocalBodyChange<A, R>(fn: (args: A) => Promise<R>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['voter-roll'] }),
  })
}
