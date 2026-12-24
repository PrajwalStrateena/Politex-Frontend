import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/families.py
// ---------------------------------------------------------------------------

export interface FamilyCounts {
  families: number
  people: number
  male: number
  female: number
  withMobile: number
  /** Families whose member counts were blank in the export */
  uncounted: number
  /** Families of one person */
  single: number
  /** Families of 7 or more */
  large: number
  /** Real households: 2 to 10 people */
  households: number
  householdPeople: number
  householdsWithMobile: number
  /** Address blocks: 51 or more people under one head (a whole address or locality) */
  blocks: number
  blockPeople: number
  /** Distinct localities (vasti, wadi, mala, gaothan…) */
  localities: number
}

/**
 * What the export's "family" is, by its member count: household 2–10, single 1, large 11–50 (a joint family or
 * one building), block 51+ (the software put a whole address under one head).
 */
export type FamilyKind = 'household' | 'single' | 'large' | 'block' | 'unknown'

export interface FamilyLocality extends FamilyCounts {
  /** Null: the address names no locality (or there is no address) */
  name: string | null
}

export interface FamilyVillage extends FamilyCounts {
  code: string
  name: string
  nameMr: string | null
  circle: string | null
  partFrom: number | null
  partTo: number | null
  /** Spellings of the village in the export */
  spellings: number
}

export interface FamilyCircle extends FamilyCounts {
  code: string
  name: string
  nameMr: string | null
  colour: string
  villages: number
}

export interface FamilySummary extends FamilyCounts {
  villageCount: number
  /** Village + locality pairs */
  localityCount: number
  noVillage: number
  noVillagePeople: number
  /** Families whose address gives a locality */
  withLocality: number
  kinds: { kind: FamilyKind; families: number; people: number; withMobile: number }[]
  loadedAt: string | null
  sourceFile: string | null
  sizes: { size: string; families: number; people: number }[]
  circles: FamilyCircle[]
  villages: FamilyVillage[]
  /** Export village names that match no village */
  unmatched: { village: string; families: number; people: number }[]
}

export interface Family {
  id: string
  head: string
  /** Full number only for roles with pii.reveal; otherwise ******1234 */
  mobile: string | null
  villageRaw: string | null
  geoCode: string | null
  village: string | null
  villageMr: string | null
  circle: string | null
  partFrom: number | null
  partTo: number | null
  /** The head's address as the export prints it */
  address: string | null
  locality: string | null
  members: number | null
  male: number | null
  female: number | null
  kind: FamilyKind
}

export type FamilySort = 'members' | 'name' | 'village' | 'locality' | 'id'

export interface FamilyParams {
  page: number
  pageSize: number
  search?: string
  /** Geo code, or NONE for families with no village */
  village?: string
  circle?: string
  /** Locality name, or NONE for families whose address names none */
  locality?: string
  kind?: Exclude<FamilyKind, 'unknown'>
  size?: string
  mobile?: 'yes' | 'no'
  sort?: FamilySort
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const familiesService = {
  summary: () => apiClient.get<FamilySummary>('/families/summary'),
  list: (params: FamilyParams) => apiClient.get<Paginated<Family>>('/families', clean(params)),
  localities: (village: string) =>
    apiClient.get<FamilyLocality[]>('/families/localities', { village }),
}

/** The localities of one village (geo code, or NONE for families with no village) */
export const useFamilyLocalities = (village: string | null) =>
  useQuery({
    queryKey: ['families', 'localities', village],
    queryFn: () => familiesService.localities(village!),
    enabled: Boolean(village),
  })

export const useFamilySummary = (enabled = true) =>
  useQuery({ queryKey: ['families', 'summary'], queryFn: familiesService.summary, enabled })

export const useFamilies = (params: FamilyParams, enabled = true) =>
  useQuery({
    queryKey: ['families', 'list', params],
    queryFn: () => familiesService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })

export interface FamilyDetail extends Family {
  sourceFile: string
  /** First word of the head's name (written surname first) */
  surname: string
  /** Families whose head has the same mobile number: likely one household */
  sameMobile: Family[]
  /** Families in the same village whose head has the same surname: possibly related (first 50) */
  sameSurname: Family[]
  sameSurnameTotal: number
}

export const useFamily = (id: string | null) =>
  useQuery({
    queryKey: ['families', 'one', id],
    queryFn: () => apiClient.get<FamilyDetail>(`/families/${encodeURIComponent(id!)}`),
    enabled: Boolean(id),
  })
