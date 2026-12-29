import { useQuery } from '@tanstack/react-query'
import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Reference lists from the database (Politex-Backend app/api/routes/reference.py). The app keeps no copies
// of them in code: ReferenceGate loads them once after sign-in, then the helpers below read them.
// ---------------------------------------------------------------------------

export interface GeoLevelInfo {
  code: string
  label: string
  sortOrder: number
  /** Used as a "ward" on the dashboard and the map */
  isWard: boolean
  /** Levels that may sit directly under this one */
  children: string[]
}

export interface ConstituencyProfile {
  code: string
  acNumber: number
  name: string
  nameMr: string | null
  district: string | null
  state: string | null
  lokSabha: string | null
  mlaName: string | null
  villages: number
  councils: number
  booths: number
  /** Where the map opens: the headquarters town, or the middle of the placed places */
  centre: { lat: number; lon: number } | null
}

export interface Reference {
  geoLevels: GeoLevelInfo[]
  permissions: { code: string; description: string }[]
  cadreDesignations: { name: string; nameMr: string | null }[]
  constituency: ConstituencyProfile | null
}

export type PublicProfile = Partial<
  Pick<
    ConstituencyProfile,
    'acNumber' | 'name' | 'nameMr' | 'district' | 'state' | 'lokSabha' | 'villages' | 'councils'
  >
>

export const referenceKeys = {
  all: ['reference'] as const,
  publicProfile: ['reference', 'public-profile'] as const,
}

let current: Reference = {
  geoLevels: [],
  permissions: [],
  cadreDesignations: [],
  constituency: null,
}

/** Called by ReferenceGate once loaded (and by tests) */
export function setReference(reference: Reference) {
  current = reference
}

export const referenceService = {
  get: () => apiClient.get<Reference>('/reference'),
  publicProfile: () => apiClient.get<PublicProfile>('/public/profile'),
}

export const useReference = () =>
  useQuery({
    queryKey: referenceKeys.all,
    queryFn: async () => {
      const reference = await referenceService.get()
      setReference(reference)
      return reference
    },
    staleTime: 30 * 60_000,
  })

/** The sign-in page: the constituency's public name and size (no sign-in needed) */
export const usePublicProfile = () =>
  useQuery({
    queryKey: referenceKeys.publicProfile,
    queryFn: referenceService.publicProfile,
    staleTime: Infinity,
    retry: false,
  })

// ---------------------------------------------------------------------------
// Helpers for code that runs outside React (master configs, CSV export)
// ---------------------------------------------------------------------------

export const geoLevels = () => current.geoLevels
export const geoLevelLabel = (code: unknown) =>
  current.geoLevels.find((l) => l.code === code)?.label ?? String(code ?? '—')
export const geoLevelChildren = (code: unknown) =>
  current.geoLevels.find((l) => l.code === code)?.children ?? []
export const geoLevelParents = (code: unknown) =>
  current.geoLevels.filter((l) => l.children.includes(String(code))).map((l) => l.code)
export const permissionCodes = () => current.permissions.map((p) => p.code)
export const cadreDesignations = () => current.cadreDesignations.map((d) => d.name)
export const constituency = () => current.constituency

/** "217 – Sangamner" for the signed-in office (Devanagari digits and the Marathi name when mr) */
export const constituencyLabel = (mr = false) => {
  const c = current.constituency
  if (!c) return mr ? 'मतदारसंघ' : 'the constituency'
  const number = mr ? c.acNumber.toLocaleString('mr-IN') : String(c.acNumber)
  return `${number} – ${(mr && c.nameMr) || c.name}`
}

/** "Sangamner" from "Sangamner Municipal Council": the town's own name, for map labels */
export const townName = (name: string) =>
  name
    .replace(
      /\s*(Municipal Council|Municipal Corporation|Nagar Parishad|Nagar Panchayat|नगर ?परिषद|नगर ?पंचायत|महानगरपालिका|नगरपालिका)\s*$/i,
      '',
    )
    .trim() || name
